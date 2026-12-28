/* ===== Mensalidades, fechamento do dia e faturamento ===== */

/* ---------- financeiro ---------- */
const isCovered = st => !!st.paidUntilYm && st.paidUntilYm >= currentYm();
function isOverdue(st) {
  if (st.status === 'Cancelada' || isCovered(st)) return false;
  // quem se matriculou neste mês, depois do dia de vencimento, ainda não está atrasado
  const desde = String(st.registeredAt || '');
  if (desde.slice(0, 7) === currentYm() && Number(desde.slice(8, 10)) >= st.dueDay) return false;
  return Number(todayISO().slice(8, 10)) > st.dueDay;
}
function isDueSoon(st) {
  if (st.status !== 'Ativa' || isCovered(st)) return false;
  const diff = st.dueDay - Number(todayISO().slice(8, 10));
  return diff >= 0 && diff <= 7;
}

async function payFee(id) {
  const st = state.students.find(s => s.id === id);
  if (!st) return;
  if (!window.nuvem?.podeGravar()) return alert('Sem conexão com a internet. O pagamento não foi registrado.');
  if (!(Number(st.fee) >= 0)) return alert('A mensalidade deste aluno está inválida. Corrija o cadastro antes de receber.');
  const method = $('pm_' + id)?.value || 'Pix';
  const cur = currentYm();
  const months = PLANS[st.plan]?.months || 1;

  let start = cur;
  if (st.paidUntilYm && st.paidUntilYm >= cur) {
    if (!confirm(`${st.name} já está pago até ${fmtYm(st.paidUntilYm)}. Registrar pagamento antecipado?`)) return;
    start = addMonthsYm(st.paidUntilYm, 1);
  }
  const coveredUntil = addMonthsYm(start, months - 1);
  st.paidUntilYm = coveredUntil;
  state.payments.unshift({
    id: 'p_' + Date.now(), date: todayISO(), studentId: id,
    amount: st.fee, method, plan: st.plan, months, coveredUntil
  });
  if (!(await saveState())) alert('O pagamento não foi confirmado pelo servidor. Tente novamente com conexão estável.');
}

function cobrarAluno(id) {
  const st = state.students.find(s => s.id === id);
  if (!st) return;
  openWa(st.phone, `Olá, ${firstName(st.name)}, tudo bem? Passando para lembrar da mensalidade (plano ${planLabel(st.plan)}) da Checkmat CTJF, com vencimento no dia ${st.dueDay}. Valor: ${money(st.fee)}. Qualquer dúvida é só chamar! 🥋`);
}

/* ---------- faturamento ---------- */
function revenueByMonth() {
  const map = {};
  const get = ym => (map[ym] ??= { ym, mens: 0, bev: 0, profit: 0, Pix: 0, 'Cartão': 0, Dinheiro: 0, other: 0 });
  const addMethod = (row, method, val) => { row[METHODS.includes(method) ? method : 'other'] += val; };
  state.payments.forEach(p => {
    const r = get(p.date.slice(0, 7));
    const v = Number(p.amount) || 0;
    r.mens += v;
    addMethod(r, p.method, v);
  });
  state.sales.forEach(x => {
    const r = get(x.date.slice(0, 7));
    const v = Number(x.total) || 0;
    r.bev += v;
    r.profit += v - (Number(x.unitCost) || 0) * (Number(x.qty) || 0);
    addMethod(r, x.method, v);
  });
  return Object.values(map).sort((a, b) => b.ym.localeCompare(a.ym));
}
function monthTotals(ym) {
  const r = revenueByMonth().find(x => x.ym === ym);
  return r || { ym, mens: 0, bev: 0, profit: 0 };
}
function exportRevenueCsv() {
  const rows = [['Mês', 'Mensalidades', 'Bebidas', 'Total', 'Pix', 'Cartão', 'Dinheiro', 'Lucro bebidas']];
  revenueByMonth().slice().reverse().forEach(r => {
    rows.push([fmtYm(r.ym), r.mens, r.bev, r.mens + r.bev, r.Pix, r['Cartão'], r.Dinheiro, r.profit].map(v => (typeof v === 'number' ? v.toFixed(2).replace('.', ',') : v)));
  });
  const csv = '\uFEFF' + rows.map(r => r.join(';')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `faturamento-mensal-${todayISO()}.csv`;
  a.click();
}

function renderFinance() {
  const ym = currentYm();
  $('finBody').innerHTML = state.students.map(s => {
    const badge = isCovered(s) ? '<span class="badge b-ok">Pago</span>'
      : isOverdue(s) ? '<span class="badge b-danger">Atrasada</span>'
      : '<span class="badge b-warn">Pendente</span>';
    const methods = METHODS.map(m => `<option>${m}</option>`).join('');
    return `<tr>
      <td>${esc(s.name)}${s.paidUntilYm ? `<br><small class="muted">pago até ${fmtYm(s.paidUntilYm)}</small>` : ''}</td>
      <td>${planLabel(s.plan)}</td>
      <td>Dia ${s.dueDay}</td>
      <td>${money(s.fee)}</td>
      <td>${badge}</td>
      <td class="actions">
        <select id="pm_${s.id}" class="inline-select">${methods}</select>
        <button class="btn-primary" data-click="payFee" data-arg="${s.id}">Registrar pgto</button>
      </td>
    </tr>`;
  }).join('');

  fillSelect('phStudent', studentOptions(true));
  fillSelect('phMethod', '<option value="">Todas as formas</option>' + [...METHODS, 'Não informado'].map(m => `<option>${m}</option>`).join(''));
  const sid = $('phStudent').value, method = $('phMethod').value, month = $('phMonth').value;
  const list = state.payments.filter(p =>
    (!sid || p.studentId === sid) && (!method || p.method === method) && (!month || p.date.startsWith(month)));
  const total = list.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  $('phTotal').textContent = `${list.length} pagamento(s) • Total: ${money(total)}`;
  $('payHistoryBody').innerHTML = list.map(p => {
    const st = state.students.find(s => s.id === p.studentId);
    return `<tr><td>${fmtDate(p.date)}</td><td>${st ? esc(st.name) : 'Removido'}</td><td>${planLabel(p.plan)}</td>
      <td>${esc(p.method)}</td><td>${money(p.amount)}</td><td>${fmtYm(p.coveredUntil)}</td></tr>`;
  }).join('') || '<tr><td colspan="6" class="muted">Nenhum pagamento encontrado.</td></tr>';
}

function dailyClosing(date) {
  const sales = state.sales.filter(x => x.date === date);
  const byProduct = {}, byMethod = {};
  METHODS.forEach(m => (byMethod[m] = 0));
  let qty = 0, total = 0, profit = 0;
  sales.forEach(x => {
    const q = Number(x.qty) || 0, v = Number(x.total) || 0;
    qty += q; total += v; profit += v - (Number(x.unitCost) || 0) * q;
    const p = (byProduct[x.name] ??= { name: x.name, qty: 0, total: 0 });
    p.qty += q; p.total += v;
    byMethod[METHODS.includes(x.method) ? x.method : 'Outros'] = (byMethod[METHODS.includes(x.method) ? x.method : 'Outros'] || 0) + v;
  });
  const fees = state.payments.filter(p => p.date === date).reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  return { sales, qty, total, profit, fees, byProduct: Object.values(byProduct).sort((a, b) => b.qty - a.qty), byMethod };
}
function renderDailyClosing() {
  if (!$('fdDate').value) $('fdDate').value = todayISO();
  const date = $('fdDate').value;
  const d = dailyClosing(date);
  $('fdKpis').innerHTML = `
    <div class="kpi"><span class="muted">Bebidas vendidas</span><strong>${d.qty} un.</strong></div>
    <div class="kpi"><span class="muted">Valor das bebidas</span><strong>${money(d.total)}</strong></div>
    <div class="kpi"><span class="muted">Lucro das bebidas</span><strong>${money(d.profit)}</strong></div>
    <div class="kpi"><span class="muted">Mensalidades recebidas</span><strong>${money(d.fees)}</strong></div>
    <div class="kpi"><span class="muted">Total do dia</span><strong>${money(d.total + d.fees)}</strong></div>`;
  $('fdByProductBody').innerHTML = d.byProduct.map(p => `<tr><td>${esc(p.name)}</td><td>${p.qty}</td><td>${money(p.total)}</td></tr>`).join('')
    || '<tr><td colspan="3" class="muted">Nenhuma bebida vendida neste dia.</td></tr>';
  $('fdByMethodBody').innerHTML = Object.entries(d.byMethod).filter(([m, v]) => v > 0 || METHODS.includes(m))
    .map(([m, v]) => `<tr><td>${esc(m)}</td><td>${money(v)}</td></tr>`).join('');

  const days = {};
  state.sales.forEach(x => { const r = (days[x.date] ??= { date: x.date, qty: 0, total: 0 }); r.qty += Number(x.qty) || 0; r.total += Number(x.total) || 0; });
  $('fdHistoryBody').innerHTML = Object.values(days).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14)
    .map(r => `<tr><td>${fmtDate(r.date)}</td><td>${r.qty}</td><td>${money(r.total)}</td></tr>`).join('')
    || '<tr><td colspan="3" class="muted">Sem vendas registradas ainda.</td></tr>';
}

function renderRevenue() {
  const rows = revenueByMonth();
  const cur = currentYm();
  const months = [];
  for (let i = 5; i >= 0; i--) months.push(addMonthsYm(cur, -i));
  const data = months.map(ym => rows.find(r => r.ym === ym) || { ym, mens: 0, bev: 0 });
  const max = Math.max(1, ...data.map(d => d.mens + d.bev));
  $('revChart').innerHTML = data.map(d => {
    const hM = Math.round((d.mens / max) * 150);
    const hB = Math.round((d.bev / max) * 150);
    return `<div class="bar-col" title="${fmtYm(d.ym)}: ${money(d.mens + d.bev)}">
      <strong class="bar-val">${money(d.mens + d.bev)}</strong>
      <div class="bar-stack"><span class="bar-bev" style="height:${hB}px"></span><span class="bar-mens" style="height:${hM}px"></span></div>
      <small>${fmtYm(d.ym)}</small>
    </div>`;
  }).join('');

  $('revBody').innerHTML = rows.map(r => `<tr>
    <td>${MONTH_NAMES[Number(r.ym.slice(5)) - 1]}/${r.ym.slice(0, 4)}</td>
    <td>${money(r.mens)}</td><td>${money(r.bev)}</td><td><strong>${money(r.mens + r.bev)}</strong></td>
    <td>${money(r.Pix)}</td><td>${money(r['Cartão'])}</td><td>${money(r.Dinheiro)}</td><td>${money(r.other)}</td><td>${money(r.profit)}</td>
  </tr>`).join('') || '<tr><td colspan="9" class="muted">Ainda não há recebimentos registrados.</td></tr>';
}
