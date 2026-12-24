/* ===== Indicadores, alertas e aniversariantes ===== */

/* =====================================================================
   RENDERIZAÇÃO
   ===================================================================== */
function nextBirthday(birth) {
  const [by, bm, bd] = birth.split('-').map(Number);
  const [ty, tm, td] = todayISO().split('-').map(Number);
  const today = new Date(ty, tm - 1, td);
  let year = ty;
  let d = new Date(year, bm - 1, bd);
  if (d < today) { year++; d = new Date(year, bm - 1, bd); }
  return { days: Math.round((d - today) / 86400000), age: year - by };
}

function renderKpis() {
  const ym = currentYm();
  const activeCount = state.students.filter(s => s.status === 'Ativa').length;
  const readyGrad = state.students.filter(s => s.classes >= 70).length;
  const overdueCount = state.students.filter(isOverdue).length;
  const t = monthTotals(ym);
  $('kpiRow').innerHTML = `
    <div class="kpi"><span class="muted">Matrículas Ativas</span><strong>${activeCount}</strong></div>
    <div class="kpi"><span class="muted">Aptos p/ Graduação (70+)</span><strong>${readyGrad}</strong></div>
    <div class="kpi"><span class="muted">Mensalidades Atrasadas</span><strong>${overdueCount}</strong></div>
    <div class="kpi"><span class="muted">Faturamento do Mês</span><strong>${money(t.mens + t.bev)}</strong></div>
    <div class="kpi"><span class="muted">Bebidas com Estoque Baixo</span><strong>${lowStockList().length}</strong></div>`;
}

function alertBlock(title, cls, items) {
  return `<div class="alert-block a-${cls}">
    <h3>${title} <span class="badge b-${cls}">${items.length}</span></h3>
    <ul class="alert-list">${items.join('')}</ul>
  </div>`;
}
function renderAlerts() {
  const blocks = [];
  const live = state.students.filter(s => s.status !== 'Cancelada');

  if (!state.settings.whatsapp) {
    blocks.push(alertBlock('Configuração pendente', 'warn', [
      `<li><span>Cadastre o WhatsApp do professor para ativar os botões da página inicial.</span>
        <button data-click="switchTab" data-arg="settings">Ir para Configurações</button></li>`
    ]));
  }

  const overdue = state.students.filter(isOverdue);
  if (overdue.length) blocks.push(alertBlock('Mensalidades atrasadas', 'danger', overdue.map(s =>
    `<li><span><strong>${esc(s.name)}</strong> — ${money(s.fee)} (venc. dia ${s.dueDay}, plano ${planLabel(s.plan)})</span>
      <button data-click="cobrarAluno" data-arg="${s.id}">Cobrar no WhatsApp</button></li>`)));

  const soon = state.students.filter(isDueSoon);
  if (soon.length) blocks.push(alertBlock('Vencimentos nos próximos 7 dias', 'warn', soon.map(s =>
    `<li><span><strong>${esc(s.name)}</strong> — ${money(s.fee)} no dia ${s.dueDay}</span>
      <button data-click="cobrarAluno" data-arg="${s.id}">Lembrar no WhatsApp</button></li>`)));

  const ready = live.filter(s => s.status === 'Ativa' && s.classes >= 70);
  if (ready.length) blocks.push(alertBlock('Aptos para troca de faixa', 'ok', ready.map(s =>
    `<li><span><strong>${esc(s.name)}</strong> — faixa ${esc(s.belt)}, ${s.classes} aulas</span>
      <button data-click="switchTab" data-arg="graduation">Ver graduação</button></li>`)));

  const near = live.filter(s => s.status === 'Ativa' && s.classes >= 60 && s.classes < 70);
  if (near.length) blocks.push(alertBlock('Perto das 70 aulas', 'info', near.map(s =>
    `<li><span><strong>${esc(s.name)}</strong> — faltam ${70 - s.classes} aula(s)</span></li>`)));

  const bdays = live.filter(s => s.birthDate).map(s => ({ s, ...nextBirthday(s.birthDate) }))
    .filter(x => x.days <= 7).sort((a, b) => a.days - b.days);
  if (bdays.length) blocks.push(alertBlock('Aniversariantes (próximos 7 dias)', 'info', bdays.map(({ s, days, age }) =>
    `<li><span><strong>${esc(s.name)}</strong> — ${days === 0 ? 'faz aniversário HOJE' : `em ${days} dia(s)`} (${age} anos)</span>
      <button data-click="parabenizar" data-arg="${s.id}">Parabenizar</button></li>`)));

  const low = lowStockList();
  if (low.length) blocks.push(alertBlock('Estoque de bebidas baixo', 'danger', low.map(p =>
    `<li><span><strong>${esc(p.name)}</strong> — restam ${p.qty} (mínimo ${p.minQty})</span>
      <button data-click="switchTab" data-arg="stock">Repor estoque</button></li>`)));

  $('overviewAlerts').innerHTML = blocks.length ? blocks.join('') : '<p class="muted">Nenhum alerta no momento. Tudo em dia! 🥋</p>';
}
function parabenizar(id) {
  const st = state.students.find(s => s.id === id);
  if (!st) return;
  openWa(st.phone, `*Feliz aniversário, ${firstName(st.name)}!*

Que sua caminhada seja sempre marcada por evolução, superação e muitas conquistas! Nunca deixe de acreditar em si, nos seus sonhos e na sua capacidade de chegar cada vez mais longe. A caminhada nem sempre será fácil, mas é a persistência diante dos desafios que nos torna mais fortes.

No tatame e na vida, o importante é seguir em frente, aprender e nunca desistir!

Saiba que você faz parte de uma família que acredita, incentiva e torce pelo seu sucesso.

*Toda a família Checkmat CTJF deseja muita saúde, felicidade e muitas vitórias nessa jornada! Oss.*`);
}

function renderBirthdays() {
  const sel = $('bdMonth');
  if (!sel.options.length) {
    sel.innerHTML = MONTH_NAMES.map((n, i) => `<option value="${i + 1}">${n}</option>`).join('');
    sel.value = String(Number(todayISO().slice(5, 7)));
  }
  const month = Number(sel.value);
  const [ty, , td] = todayISO().split('-').map(Number);
  const curMonth = Number(todayISO().slice(5, 7));
  const list = state.students
    .filter(s => s.birthDate && Number(s.birthDate.slice(5, 7)) === month)
    .sort((a, b) => Number(a.birthDate.slice(8)) - Number(b.birthDate.slice(8)));
  $('bdBody').innerHTML = list.map(s => {
    const day = Number(s.birthDate.slice(8));
    const isToday = month === curMonth && day === td;
    return `<tr>
      <td>${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')} ${isToday ? '<span class="badge b-ok">HOJE</span>' : ''}</td>
      <td><strong>${esc(s.name)}</strong></td>
      <td>${ty - Number(s.birthDate.slice(0, 4))} anos</td>
      <td>${esc(s.belt)}</td>
      <td><button data-click="parabenizar" data-arg="${s.id}">Parabenizar no WhatsApp</button></td>
    </tr>`;
  }).join('') || '<tr><td colspan="5" class="muted">Nenhum aniversariante neste mês.</td></tr>';
  const without = state.students.filter(s => !s.birthDate).length;
  $('bdNote').textContent = without ? `${without} aluno(s) sem data de nascimento cadastrada (edite o cadastro do aluno para incluir).` : '';
}
