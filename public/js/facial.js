/* ===== Reconhecimento facial (check-in) ===== */
// Roda no próprio navegador com a biblioteca face-api. Guarda só 128 números por rosto, sem a imagem.
const FACE_BASE = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15';
const FACE_LIMIT = 0.5; // quanto menor, mais rigoroso
let faceReady = null, faceStream = null, faceSession = 0;

function loadFaceApi() {
  faceReady ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = FACE_BASE + '/dist/face-api.js';
    s.onload = resolve;
    s.onerror = () => { s.remove(); reject(new Error('sem internet')); };
    document.head.appendChild(s);
  }).then(() => Promise.all(['tinyFaceDetector', 'faceLandmark68Net', 'faceRecognitionNet']
    .map(n => faceapi.nets[n].loadFromUri(FACE_BASE + '/model'))))
    .catch(e => { faceReady = null; throw e; });
  return faceReady;
}
const faceMsg = t => { $('faceMsg').textContent = t; };
const wait = ms => new Promise(r => setTimeout(r, ms));

// Abre a câmera. Devolve o número da sessão, ou 0 se falhou ou foi fechada.
async function startCamera(title) {
  closeFace();
  const session = ++faceSession;
  $('faceTitle').textContent = title;
  faceMsg('Carregando a câmera…');
  $('faceModal').classList.remove('hidden');
  try {
    await loadFaceApi();
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
    if (session !== faceSession) { stream.getTracks().forEach(t => t.stop()); return 0; }
    faceStream = stream;
    $('faceVideo').srcObject = stream;
    await $('faceVideo').play();
  } catch (e) {
    console.error(e);
    if (session === faceSession) faceMsg(e.name === 'NotAllowedError' ? 'Permita o uso da câmera no navegador.' : 'Não foi possível abrir o reconhecimento. Confira a câmera e a internet.');
    return 0;
  }
  return session === faceSession ? session : 0;
}
function closeFace() {
  faceSession++;
  faceStream?.getTracks().forEach(t => t.stop());
  faceStream = null;
  $('faceVideo').srcObject = null;
  $('faceModal').classList.add('hidden');
}
async function readFace() {
  const found = await faceapi.detectSingleFace($('faceVideo'), new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();
  return found ? Array.from(found.descriptor) : null;
}
const faceDistance = (a, b) => Math.sqrt(a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0));
// Só aceita quando o melhor resultado é bom e bem separado do segundo.
function matchFace(face) {
  const [best, second] = state.students.filter(s => s.status === 'Ativa' && Array.isArray(s.face))
    .map(s => ({ s, d: faceDistance(face, s.face) })).sort((a, b) => a.d - b.d);
  return best && best.d < FACE_LIMIT && (!second || second.d - best.d > 0.05) ? best.s : null;
}

async function openCheckin() {
  if (!state.students.some(s => s.status === 'Ativa' && s.face)) return alert('Nenhum rosto cadastrado ainda. O professor cadastra em Painel > Alunos.');
  const session = await startCamera('Check-in');
  let last = null;
  while (session && session === faceSession) {
    faceMsg('Olhe para a câmera…');
    const face = await readFace();
    if (session !== faceSession) return;
    const st = face && matchFace(face);
    // precisa reconhecer a mesma pessoa duas vezes seguidas
    if (st && st.id === last) {
      const novo = addAttendance(st, todayISO());
      const faltam = remainingClasses(st);
      faceMsg(`${novo ? 'Presença registrada' : 'Presença de hoje já registrada'}, ${firstName(st.name)}! ` +
        (faltam ? `Faltam ${faltam} aulas para a graduação.` : 'Você completou as 70 aulas!'));
      last = null;
      await wait(4000);
    } else {
      last = st ? st.id : null;
      await wait(500);
    }
  }
}
async function enrollFace(id) {
  const st = state.students.find(s => s.id === id);
  if (!st || !confirm(`${st.name} autoriza o uso do rosto para registrar presença? (Menor de idade: precisa do responsável.)`)) return;
  const session = await startCamera(`Rosto de ${firstName(st.name)}`);
  const samples = [];
  while (session && session === faceSession && samples.length < 3) {
    faceMsg(`Olhe para a câmera, só você no quadro… ${samples.length}/3`);
    const face = await readFace();
    if (session !== faceSession) return;
    if (face) samples.push(face);
    await wait(600);
  }
  if (!session || session !== faceSession) return;
  const atual = state.students.find(s => s.id === id);
  if (!atual || !isAdmin) return closeFace();
  atual.face = samples[0].map((_, i) => (samples[0][i] + samples[1][i] + samples[2][i]) / 3);
  closeFace();
  saveState();
  alert('Rosto cadastrado.');
}
function removeFace(id) {
  const st = state.students.find(s => s.id === id);
  if (!st || !confirm(`Apagar o rosto cadastrado de ${st.name}?`)) return;
  st.face = null;
  saveState();
}
