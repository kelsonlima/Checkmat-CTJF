/* ===== Renderização geral, proteção do administrador e inicialização ===== */

function clearPanel() {
  document.querySelectorAll('#app tbody').forEach(el => (el.innerHTML = ''));
  ['kpiRow', 'overviewAlerts', 'trSummary', 'revChart', 'plansEditor', 'fdKpis', 'fdByProductBody', 'fdByMethodBody', 'fdHistoryBody', 'attStudent', 'trStudent', 'phStudent', 'phMethod', 'slProduct', 'msProduct', 'slMethod']
    .forEach(id => ($(id).innerHTML = ''));
  ['cfgWhatsapp', 'cfgPix'].forEach(id => ($(id).value = ''));
}

function captureInputState() {
  const fields = {};
  document.querySelectorAll('input, select, textarea').forEach(el => {
    if (!el.id || el.type === 'file') return;
    fields[el.id] = { value: el.value, checked: el.checked };
  });
  const active = document.activeElement;
  return { fields, activeId: active?.id || '', start: active?.selectionStart, end: active?.selectionEnd };
}

function restoreInputState(snapshot) {
  if (!snapshot) return;
  Object.entries(snapshot.fields).forEach(([id, data]) => {
    const el = $(id);
    if (!el || el.type === 'file') return;
    if (el.type === 'checkbox' || el.type === 'radio') el.checked = data.checked;
    else el.value = data.value;
  });
  const active = $(snapshot.activeId);
  if (active) {
    active.focus({ preventScroll: true });
    if (typeof snapshot.start === 'number' && typeof active.setSelectionRange === 'function') active.setSelectionRange(snapshot.start, snapshot.end);
  }
}

function renderAll({ preserveInput = false } = {}) {
  const inputState = preserveInput ? captureInputState() : null;
  renderLanding();
  if (currentStudentId) renderStudentScreen(false);
  if (!isAdmin) { clearPanel(); return; } // dados do painel nunca ficam na tela sem login
  renderKpis();
  renderAlerts();
  renderStudents();
  renderGraduation();
  renderAttendance();
  renderTrainings();
  renderFinance();
  renderDailyClosing();
  renderRevenue();
  renderStock();
  renderBirthdays();
  fillPlanSelects();
  renderPlans();
  renderSettings();
  restoreInputState(inputState);
}

// Qualquer função do painel só executa com o administrador logado
['toggleEditAbout', 'saveAbout', 'saveStudent', 'editStudent', 'deleteStudent', 'enrollFace', 'removeFace', 'addDegree', 'removeDegree', 'changeBelt',
 'registerAttendance', 'removeAttendance', 'payFee', 'cobrarAluno', 'parabenizar', 'exportRevenueCsv',
 'saveProduct', 'editProduct', 'deleteProduct', 'sellProduct', 'moveStock', 'saveSettings', 'savePlans',
  'exportBackup', 'importBackup', 'resetAccess'].forEach(name => {
  const fn = window[name];
  window[name] = function (...args) {
    if (!isAdmin) { alert('Acesso restrito ao administrador.'); return; }
    return fn.apply(this, args);
  };
});

resetStudentForm();
renderAll();
