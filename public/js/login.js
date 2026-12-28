/* ===== Login, senha e navegação do painel ===== */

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

function setAuthMsg(msg, ok) {
  $('authMsg').textContent = msg;
  $('authMsg').classList.toggle('ok', !!ok);
}

function openLogin() {
  $('authCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
  $('authLogin').focus();
}
function enterApp() {
  isAdmin = true;
  currentStudentId = null;
  $('studentModal').classList.add('hidden');
  $('landing').classList.add('is-admin');
  $('authLogin').value = ''; $('authPass').value = ''; setAuthMsg('');
  $('landing').classList.add('hidden');
  $('app').classList.remove('hidden');
  renderAll();
}

async function authSubmit() {
  setAuthMsg('');
  const login = normalizeLogin($('authLogin').value);
  const pass = $('authPass').value;
  if (!login) return setAuthMsg('Informe seu login.');
  if (!loginValid($('authLogin').value)) return setAuthMsg('Use de 3 a 30 letras ou números no login.');
  if (!pass) return setAuthMsg('Informe sua senha.');
  if (!window.nuvem) return setAuthMsg('Sem conexão com o servidor. Confira a internet.');
  $('authPass').value = '';
  await window.nuvem.entrarSenha(login, pass);
}

async function forgotPassword() {
  const login = normalizeLogin($('authLogin').value);
  if (!login || !loginValid(login)) return setAuthMsg('Digite seu login acima e clique novamente para pedir a redefinição.');
  const email = await window.nuvem?.emailDoLogin(login).catch(() => '');
  if (email && !email.endsWith('@checkmat-ctjf.firebaseapp.com')) {
    try {
      await window.nuvem.enviarResetSenha(email);
      return setAuthMsg('Enviamos um link de redefinição para o seu e-mail.', true);
    } catch (e) {
      console.warn('Recuperação por e-mail indisponível:', e);
    }
  }
  const phone = state.settings.whatsapp;
  if (!phone) return setAuthMsg('Peça ao professor a redefinição da sua senha.');
  const url = waLink(phone, `Olá, professor! Esqueci a senha do login ${login} e preciso redefinir meu acesso à Checkmat CTJF.`);
  setAuthMsg('Abrindo o WhatsApp do professor para solicitar uma nova senha.', true);
  window.open(url, '_blank', 'noopener');
}

function logout() {
  closeFace();
  window.nuvem?.sair(); // sai da conta e recarrega, limpando os dados da memória
}
function backToLanding() { logout(); }

function switchTab(tab) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('[id^="tab-"]').forEach(el => el.classList.toggle('hidden', el.id !== 'tab-' + tab));
}
