/* ===== Funções auxiliares ===== */

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeId = v => String(v ?? '').replace(/[^\w-]/g, '_');
const normalizeLogin = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const loginFromName = name => normalizeLogin(String(name || '').replace(/\s+/g, ''));
const loginValid = v => /^[a-z0-9]{3,30}$/i.test(String(v || '').trim());
const money = n => 'R$ ' + (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function ageOf(birth) {
  if (!birth) return null;
  const [y, m, d] = birth.split('-').map(Number);
  const [ty, tm, td] = todayISO().split('-').map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}
// Sem data de nascimento, todas as faixas ficam disponíveis.
const isKids = birth => ageOf(birth) !== null && ageOf(birth) >= 4 && ageOf(birth) <= KIDS_MAX_AGE;
const categoryOf = st => (isKids(st.birthDate) ? 'Kids' : 'Adulto');
const beltsFor = birth => {
  const age = ageOf(birth);
  if (age === null) return ALL_BELTS;
  if (age < 4) return ['Branca'];
  if (age <= 6) return ['Branca', 'Cinza e branca', 'Cinza', 'Cinza e preta'];
  if (age <= 9) return ['Branca', 'Cinza e branca', 'Cinza', 'Cinza e preta', 'Amarela e branca', 'Amarela', 'Amarela e preta'];
  if (age <= 12) return ['Branca', 'Cinza e branca', 'Cinza', 'Cinza e preta', 'Amarela e branca', 'Amarela', 'Amarela e preta', 'Laranja e branca', 'Laranja', 'Laranja e preta'];
  if (age <= 15) return KIDS_BELTS;
  if (age <= 17) return ['Branca', 'Azul', 'Roxa'];
  if (age === 18) return ['Branca', 'Azul', 'Roxa', 'Marrom'];
  return BELTS;
};
const beltOptions = (birth, selected) => beltsFor(birth).map(b => `<option${b === selected ? ' selected' : ''}>${b}</option>`).join('');
// Atualiza a lista de faixas de um formulário conforme a data de nascimento.
function syncBelts(beltId, birthId, selected) {
  const el = $(beltId);
  el.innerHTML = beltOptions($(birthId).value, selected ?? el.value);
}
const maxDegrees = belt => (belt === 'Preta' ? 6 : 4);
const degreesOf = st => Math.min(maxDegrees(st.belt), Math.max(0, Number(st.degrees) || 0));
const remainingClasses = st => Math.max(0, 70 - (st.classes || 0));
const firstName = n => String(n || '').trim().split(/\s+/)[0] || '';

// Data local (evita o erro de fuso do toISOString, que "vira o dia" à noite no Brasil)
function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
const currentYm = () => todayISO().slice(0, 7);
const fmtDate = iso => (iso ? iso.split('-').reverse().join('/') : '-');
const fmtYm = ym => (ym ? ym.slice(5) + '/' + ym.slice(0, 4) : '-');
function addMonthsYm(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`;
}
function fillSelect(id, html) {
  const el = $(id);
  const prev = el.value;
  el.innerHTML = html;
  if ([...el.options].some(o => o.value === prev)) el.value = prev;
}
function waLink(phone, msg) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length <= 11) digits = '55' + digits;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}
function openWa(phone, msg) {
  const url = waLink(phone, msg);
  if (!url) return alert('Telefone não cadastrado.');
  window.open(url, '_blank', 'noopener');
}
