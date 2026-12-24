/* ===== Renderização geral, proteção do administrador e inicialização ===== */

function clearPanel() {
  document.querySelectorAll('#app tbody').forEach(el => (el.innerHTML = ''));
  ['kpiRow', 'overviewAlerts', 'trSummary', 'revChart', 'plansEditor', 'fdKpis', 'fdByProductBody', 'fdByMethodBody', 'fdHistoryBody', 'attStudent', 'trStudent', 'phStudent', 'phMethod', 'slProduct', 'msProduct', 'slMethod']
    .forEach(id => ($(id).innerHTML = ''));
  ['cfgWhatsapp', 'cfgPix'].forEach(id => ($(id).value = ''));
}

function renderAll() {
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
}

// Qualquer função do painel só executa com o administrador logado
['uploadProfPhoto', 'toggleEditAbout', 'saveAbout', 'saveStudent', 'editStudent', 'deleteStudent', 'enrollFace', 'removeFace', 'addDegree', 'removeDegree', 'changeBelt',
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
