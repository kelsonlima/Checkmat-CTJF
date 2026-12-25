/* ===== Matrícula e tela do aluno ===== */

/* ---------- matrícula (aluno novo) ---------- */
let regPhotoData = '';
let regExistingId = null;
let regGoogle = null; // conta Google usada na matrícula, quando houver

function resizeImage(file, max = 420) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('imagem inválida')); };
    img.src = url;
  });
}
async function onRegPhoto(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    regPhotoData = await resizeImage(file);
    $('regPhotoPreview').src = regPhotoData;
    $('regPhotoPreview').classList.remove('hidden');
  } catch {
    $('regMsg').textContent = 'Não foi possível ler essa imagem. Tente outra foto.';
  }
}

function openRegister(cpf, opts = {}) {
  regExistingId = opts.existingId || null;
  regPhotoData = '';
  regGoogle = opts.google || null;
  $('regPassBox').classList.toggle('hidden', !!regGoogle);
  ['regName', 'regLogin', 'regBirth', 'regPhone', 'regPass', 'regPass2'].forEach(id => ($(id).value = ''));
  $('regConsent').checked = false;
  $('regPhoto').value = '';
  $('regPhotoPreview').classList.add('hidden');
  $('regMsg').textContent = '';
  $('regCpf').value = cpf ? formatCpf(cpf) : '';
  $('regModality').value = 'Jiu-Jitsu';
  $('regDueDay').value = 10;
  $('regMethod').value = 'Pix';
  $('regPlan').innerHTML = Object.entries(PLANS).map(([k, p]) => `<option value="${k}">${p.label} — ${money(state.settings.plans[k])}</option>`).join('');
  updateRegPlanInfo();
  $('regNote').textContent = opts.note || 'Preencha seus dados para fazer parte da equipe.';
  if (regExistingId) {
    const st = state.students.find(s => s.id === regExistingId);
    if (st) {
      $('regName').value = st.name;
      $('regLogin').value = st.login || loginFromName(st.name);
      $('regBirth').value = st.birthDate || '';
      $('regPhone').value = st.phone || '';
      $('regModality').value = st.modality || 'Jiu-Jitsu';
      $('regCpf').value = formatCpf(st.cpf);
    }
  }
  if (regGoogle) $('regName').value = regGoogle.name;
  syncBelts('regBelt', 'regBirth', 'Branca');
  $('regCpf').readOnly = !!regExistingId;
  $('regPlanBox').classList.toggle('hidden', !!regExistingId);
  $('regModal').classList.remove('hidden');
  $('regModal').scrollTop = 0;
}
function updateRegPlanInfo() {
  const key = $('regPlan').value;
  $('regPlanInfo').textContent = (state.settings.planFeatures[key] || []).join(' • ');
}
function closeRegister() { $('regModal').classList.add('hidden'); }

async function saveRegistration() {
  const msg = t => { $('regMsg').textContent = t; };
  const name = $('regName').value.trim();
  const cpf = onlyDigits($('regCpf').value);
  const birthDate = $('regBirth').value;
  const phone = $('regPhone').value.trim();
  const login = normalizeLogin($('regLogin').value);
  const modality = $('regModality').value;
  const pass = $('regPass').value;
  if (name.split(/\s+/).length < 2) return msg('Informe seu nome completo.');
  if (!loginValid($('regLogin').value)) return msg('Use de 3 a 30 letras ou números no login.');
  if (!cpfValid(cpf)) return msg('CPF inválido. Confira os números.');
  if (!birthDate || birthDate > todayISO()) return msg('Informe uma data de nascimento válida.');
  if (onlyDigits(phone).length < 10) return msg('Informe um telefone com DDD.');
  if (!regGoogle && pass.length < 6) return msg('A senha precisa ter pelo menos 6 caracteres.');
  if (!regGoogle && pass !== $('regPass2').value) return msg('As senhas não conferem.');
  if (!$('regConsent').checked) return msg('É preciso autorizar o uso dos dados para concluir a matrícula.');

  let st = state.students.find(s => s.cpf === cpf);
  if (st && st.passHash) return msg('Este CPF já tem cadastro. Entre com seu login e senha e depois vincule sua conta Google.');
  if (st && st.googleUid) return msg('Este CPF já tem cadastro. Entre com o Google.');
  if (st && st.id !== regExistingId) return msg('Este CPF já está vinculado a um aluno. Feche esta tela e tente entrar.');
  if (state.students.some(s => s.login === login && s.id !== st?.id)) return msg('Este login já está em uso. Escolha outro.');

  const passSalt = regGoogle ? '' : randomHex(16);
  const passHash = regGoogle ? '' : await hashPass(pass, passSalt);
  if (st) {
    Object.assign(st, { name, login, birthDate, phone, modality, passSalt, passHash });
    if (regPhotoData) st.photo = regPhotoData;
  } else {
    const plan = $('regPlan').value;
    const belt = $('regBelt').value;
    st = {
      id: 's_' + Date.now(), name, login, cpf, birthDate, phone, modality, belt, status: 'Ativa', plan,
      fee: state.settings.plans[plan] ?? 0,
      dueDay: Math.min(28, Math.max(1, Number($('regDueDay').value) || 10)),
      preferredMethod: $('regMethod').value, photo: regPhotoData,
      passSalt, passHash, classes: 0, degrees: 0, paidUntilYm: '', registeredAt: todayISO(),
      history: [`${belt} (cadastro)`]
    };
    state.students.push(st);
  }
  if (regGoogle) Object.assign(st, { googleUid: regGoogle.uid, email: regGoogle.email });
  saveState();
  closeRegister();
  showStudentScreen(st.id, true);
}

/* ---------- tela do aluno cadastrado ---------- */
let currentStudentId = null;

function showStudentScreen(id, justRegistered) {
  currentStudentId = id;
  renderStudentScreen(justRegistered);
  $('studentModal').classList.remove('hidden');
  $('studentModal').scrollTop = 0;
}
function studentLogout() {
  window.googleSignOut?.();
  currentStudentId = null;
  $('studentScreen').innerHTML = '';
  $('studentModal').classList.add('hidden');
}
function renderStudentScreen(justRegistered) {
  const st = state.students.find(s => s.id === currentStudentId);
  if (!st) return studentLogout();
  const pct = Math.min(100, Math.round(((st.classes || 0) / 70) * 100));
  const photo = String(st.photo || '').startsWith('data:image/')
    ? `<img class="stu-photo" src="${esc(st.photo)}" alt="Foto de ${esc(st.name)}" />`
    : `<div class="stu-initials">${esc(firstName(st.name).slice(0, 1).toUpperCase())}</div>`;
  const method = st.preferredMethod || 'Pix';
  let payNote;
  if (isCovered(st)) {
    payNote = `Mensalidade em dia até <strong>${fmtYm(st.paidUntilYm)}</strong>. Obrigado!`;
  } else if (method === 'Pix') {
    payNote = state.settings.pixKey
      ? `Pagamento por <strong>Pix</strong>. Chave: <strong>${esc(state.settings.pixKey)}</strong> <button class="btn-copy" data-click="copyPix">Copiar</button><br>Depois do pagamento, avise o professor para confirmar.`
      : `Pagamento por <strong>Pix</strong>. Combine a chave com o professor e avise quando pagar.`;
  } else {
    payNote = `Pagamento em <strong>${esc(method === 'Cartão' ? 'cartão' : 'dinheiro')}</strong>, direto com o professor na academia.`;
  }
  $('studentScreen').innerHTML = `
    <div class="stu-hero">
      <span class="tag">${justRegistered ? 'Matrícula realizada!' : 'Aluno cadastrado'}</span>
      <div class="u-mt-14">${photo}</div>
      <h2>${justRegistered ? 'Bem-vindo(a)' : 'Olá'}, ${esc(firstName(st.name))}!</h2>
      <p class="u-m-0 u-text-16 muted">${justRegistered ? 'Agora você faz parte da' : 'Você faz parte da'} <strong class="accent">Checkmat CTJF</strong>.</p>
      <div class="belt-wrap">
        <div class="belt-bar belt-${esc(st.belt)}" style="background:${BELT_COLORS[st.belt] || '#999'}">
          <span class="belt-tip">${'<i></i>'.repeat(degreesOf(st))}</span>
        </div>
        <div class="belt-name">Faixa ${esc(st.belt)}</div>
        <span class="muted">${categoryOf(st)}</span>
      </div>
    </div>
    <div class="countdown">
      <strong>${Math.max(0, 70 - (st.classes || 0))}</strong>
      <span>${(st.classes || 0) >= 70 ? 'Aulas concluídas! Aguardando o professor.' : 'aulas para a graduação'}</span>
    </div>
    <div class="stu-info">
      <div class="kpi"><span class="muted">Modalidade</span><strong>${esc(st.modality || 'Jiu-Jitsu')}</strong></div>
      <div class="kpi"><span class="muted">Plano</span><strong>${planLabel(st.plan)} — ${money(st.fee)}</strong><small class="muted">Vencimento todo dia ${st.dueDay}</small></div>
      <div class="kpi"><span class="muted">Graus na faixa</span><strong>${degreesOf(st)}/${maxDegrees(st.belt)}</strong></div>
      <div class="kpi"><span class="muted">Aulas neste ciclo</span><strong>${st.classes || 0}/70</strong>
        <div class="u-mt-8 progress"><span style="width:${pct}%"></span></div></div>
    </div>
    <div class="pay-note">${payNote}</div>
    <div class="u-justify-between row">
      <button class="btn-wa" data-click="studentWhatsApp">Falar com o professor</button>
      ${st.googleUid ? '' : '<button data-click="linkGoogle">Vincular conta Google</button>'}
      <button data-click="studentLogout">Sair</button>
    </div>`;
}
function studentWhatsApp() {
  const st = state.students.find(s => s.id === currentStudentId);
  if (!st) return;
  const num = state.settings.whatsapp;
  if (!num) return alert('O contato do professor está sendo configurado.');
  openWa(num, `Olá, professor! Sou ${st.name}, aluno(a) da Checkmat CTJF (plano ${planLabel(st.plan)}, pagamento via ${st.preferredMethod || 'Pix'}). Gostaria de falar com você.`);
}
