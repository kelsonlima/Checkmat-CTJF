/* ===== CPF, senha, login e navegação do painel ===== */

/* ---------- CPF, senha e sessões ---------- */
const BELT_COLORS = {
  'Cinza e branca': '#9ca3af',
  Cinza: '#9ca3af',
  'Cinza e preta': '#9ca3af',
  'Amarela e branca': '#facc15',
  Amarela: '#facc15',
  'Amarela e preta': '#facc15',
  'Laranja e branca': '#f97316',
  Laranja: '#f97316',
  'Laranja e preta': '#f97316',
  'Verde e branca': '#16a34a',
  Verde: '#16a34a',
  'Verde e preta': '#16a34a',
  Branca: '#f3f4f6',
  Azul: '#2563eb',
  Roxa: '#7c3aed',
  Marrom: '#78350f',
  Preta: '#161616'
};
const onlyDigits = v => String(v || '').replace(/\D/g, '');
const formatCpf = v => {
  const d = onlyDigits(v).slice(0, 11);
  return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2');
};
const maskCpf = v => (onlyDigits(v).length === 11 ? '•••.•••.•••-' + onlyDigits(v).slice(9) : '');
function maskCpfInput(el) { el.value = formatCpf(el.value); }
function onAuthIdInput(el) { if (/^[\d.\-\s]*$/.test(el.value) && /\d/.test(el.value)) el.value = formatCpf(el.value); }
function cpfValid(v) {
  const d = onlyDigits(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = len => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

const randomHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
async function hashPass(pass, salt) {
  const data = new TextEncoder().encode(pass);
  if (crypto?.subtle) {
    const key = await crypto.subtle.importKey('raw', data, 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381; // alternativa fraca para navegadores sem Web Crypto
  for (const b of new TextEncoder().encode(salt + pass)) h = ((h << 5) + h + b) >>> 0;
  return 'weak' + h.toString(16);
}

let failCount = 0, lockUntil = 0;
function authFail(msg) {
  failCount++;
  if (failCount >= 5) { lockUntil = Date.now() + 30000; failCount = 0; }
  $('authMsg').textContent = msg;
  $('authPass').value = '';
}
function setAuthMsg(msg, ok) {
  $('authMsg').textContent = msg;
  $('authMsg').classList.toggle('ok', !!ok);
}

function openLogin() {
  $('authCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
  $('authId').focus();
}
function enterApp() {
  isAdmin = true;
  currentStudentId = null;
  $('studentModal').classList.add('hidden');
  $('landing').classList.add('is-admin');
  $('authId').value = ''; $('authPass').value = ''; setAuthMsg('');
  $('landing').classList.add('hidden');
  $('app').classList.remove('hidden');
  renderAll();
}

async function authSubmit() {
  setAuthMsg('');
  if (Date.now() < lockUntil) return setAuthMsg(`Muitas tentativas. Aguarde ${Math.ceil((lockUntil - Date.now()) / 1000)}s.`);
  const id = $('authId').value.trim();
  const pass = $('authPass').value;
  if (!id) return setAuthMsg('Informe seu CPF.');

  // aluno
  const digits = onlyDigits(id);
  if (digits.length !== 11) return setAuthMsg('Informe um CPF com 11 dígitos. O administrador entra com o Google.');
  if (!cpfValid(digits)) return setAuthMsg('CPF inválido. Confira os números.');

  const st = state.students.find(s => s.cpf === digits);
  if (!st) {
    setAuthMsg('');
    return openRegister(digits, { note: 'CPF novo por aqui! Faça sua matrícula para entrar na Checkmat CTJF.' });
  }
  if (!st.passHash && st.googleUid) return setAuthMsg('Este cadastro usa o Google. Clique em "Entrar com Google".');
  if (!st.passHash) {
    return openRegister(digits, { existingId: st.id, note: `Olá, ${firstName(st.name)}! Complete seu cadastro e crie sua senha de acesso.` });
  }
  if (!pass) return setAuthMsg('Informe sua senha.');
  const hash = await hashPass(pass, st.passSalt);
  if (hash !== st.passHash) return authFail('CPF ou senha inválidos.');
  failCount = 0;
  $('authId').value = ''; $('authPass').value = '';
  showStudentScreen(st.id, false);
}

function logout() {
  closeFace();
  window.googleSignOut?.();
  isAdmin = false;
  $('landing').classList.remove('is-admin');
  $('aboutEditor').classList.add('hidden');
  $('authId').value = ''; $('authPass').value = '';
  $('app').classList.add('hidden');
  renderAll();
  $('landing').classList.remove('hidden');
}
function backToLanding() { logout(); }

function switchTab(tab) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('[id^="tab-"]').forEach(el => el.classList.toggle('hidden', el.id !== 'tab-' + tab));
}
