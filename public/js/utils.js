/* ===== Funções auxiliares ===== */

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeId = v => String(v ?? '').replace(/[^\w-]/g, '_');
const money = n => 'R$ ' + (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const maxDegrees = belt => (belt === 'Preta' ? 6 : 4);
const remainingClasses = st => Math.max(0, 70 - (st.classes || 0));
const beltLabel = st => st.belt + (st.degrees ? ` • ${st.degrees} grau${st.degrees > 1 ? 's' : ''}` : '');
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
