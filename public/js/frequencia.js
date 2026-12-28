/* ===== Frequência e histórico de treinos ===== */

/* ---------- frequência / treinos ---------- */
function registerAttendance() {
  const studentId = $('attStudent').value;
  const date = $('attDate').value || todayISO();
  const st = state.students.find(s => s.id === studentId);
  if (!st) return;
  if (!addAttendance(st, date)) alert(`${st.name} já tem presença registrada em ${fmtDate(date)}.`);
}
// Usada pelo painel e pelo check-in facial. Uma presença por aluno por dia.
function addAttendance(st, date) {
  if (state.attendance.some(a => a.studentId === st.id && a.date === date)) return false;
  st.classes = (st.classes || 0) + 1;
  state.attendance.unshift({ id: 'a_' + Date.now(), date, studentId: st.id, belt: st.belt });
  saveState();
  return true;
}
function removeAttendance(id) {
  const a = state.attendance.find(x => x.id === id);
  if (!a || !confirm('Remover este registro de presença? A contagem de aulas do aluno diminui em 1.')) return;
  const st = state.students.find(s => s.id === a.studentId);
  // presença anterior à última graduação não mexe no contador atual
  if (st && !(Number(a.id.slice(2)) <= st.graduatedAt)) st.classes = Math.max(0, (st.classes || 0) - 1);
  state.attendance = state.attendance.filter(x => x.id !== id);
  saveState();
}
function clearPaymentFilters() {
  $('phStudent').value = '';
  $('phMethod').value = '';
  $('phMonth').value = '';
  renderFinance();
}

function renderAttendance() {
  fillSelect('attStudent', studentOptions(false));
  if (!$('attDate').value) $('attDate').value = todayISO();
  $('attBody').innerHTML = state.attendance.slice(0, 100).map(a => {
    const st = state.students.find(s => s.id === a.studentId);
    return `<tr><td>${fmtDate(a.date)}</td><td>${st ? esc(st.name) : 'Removido'}</td><td>${esc(a.belt || st?.belt || '-')}</td>
      <td><button class="btn-danger" data-click="removeAttendance" data-arg="${esc(a.id)}">Remover</button></td></tr>`;
  }).join('');
}

function renderTrainings() {
  fillSelect('trStudent', studentOptions(true));
  const sid = $('trStudent').value;
  const monthInput = $('trMonth');
  const month = monthInput.value;
  if (month && (month < '2027-01' || month > '2040-12')) monthInput.value = '';
  const selectedMonth = monthInput.value;
  const list = state.attendance
    .filter(a => (!sid || a.studentId === sid) && (!selectedMonth || a.date.startsWith(selectedMonth)))
    .sort((a, b) => b.date.localeCompare(a.date));

  const cards = [`<div class="kpi"><span class="muted">Treinos no período</span><strong>${list.length}</strong></div>`];
  if (sid) {
    const st = state.students.find(s => s.id === sid);
    const last = state.attendance.filter(a => a.studentId === sid).map(a => a.date).sort().pop();
    cards.push(`<div class="kpi"><span class="muted">Ciclo atual (faixa ${esc(st?.belt || '')})</span><strong>${st?.classes ?? 0}/70</strong></div>`);
    cards.push(`<div class="kpi"><span class="muted">Último treino</span><strong>${fmtDate(last)}</strong></div>`);
  } else {
    cards.push(`<div class="kpi"><span class="muted">Alunos que treinaram</span><strong>${new Set(list.map(a => a.studentId)).size}</strong></div>`);
  }
  $('trSummary').innerHTML = cards.join('');

  $('trBody').innerHTML = list.map(a => {
    const st = state.students.find(s => s.id === a.studentId);
    const wd = WEEKDAYS[new Date(a.date + 'T12:00:00').getDay()];
    return `<tr><td>${fmtDate(a.date)}</td><td>${wd}</td><td>${st ? esc(st.name) : 'Removido'}</td><td>${esc(a.belt || st?.belt || '-')}</td></tr>`;
  }).join('') || '<tr><td colspan="4" class="muted">Nenhum treino encontrado para este filtro.</td></tr>';
}
