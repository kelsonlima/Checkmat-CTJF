/* ===== Liga os botões e campos do HTML às funções ===== */

// No HTML, data-click="nome" (ou data-change, data-input, data-enter) indica qual ação executar.
// data-arg="..." envia um valor para a ação.
// As funções são chamadas pelo nome na hora do clique, para respeitar a proteção do administrador.
// window.googleLogin e companhia vêm de js/firebase/auth-google.js
const semGoogle = () => setAuthMsg('Login com Google indisponível. Abra o site com "npm run dev" e confira a internet.');
const ACTIONS = {
  openCheckin: () => openCheckin(),
  closeFace: () => closeFace(),
  enrollFace: el => enrollFace(el.dataset.arg),
  removeFace: el => removeFace(el.dataset.arg),
  syncRegBelts: () => syncBelts('regBelt', 'regBirth'),
  syncStudentBelts: () => syncBelts('stBelt', 'stBirth'),
  addDegree: el => addDegree(el.dataset.arg),
  removeDegree: el => removeDegree(el.dataset.arg),
  changeBelt: el => changeBelt(el),
  loginGoogle: () => (window.googleLogin || semGoogle)(),
  linkGoogle: () => (window.googleLink || (() => alert('Login com Google indisponível.')))(),
  authSubmit: () => authSubmit(),
  backToLanding: () => backToLanding(),
  clearPaymentFilters: () => clearPaymentFilters(),
  closeRegister: () => closeRegister(),
  cobrarAluno: el => cobrarAluno(el.dataset.arg),
  copyPix: () => copyPix(),
  deleteProduct: el => deleteProduct(el.dataset.arg),
  deleteStudent: el => deleteStudent(el.dataset.arg),
  editProduct: el => editProduct(el.dataset.arg),
  editStudent: el => editStudent(el.dataset.arg),
  exportBackup: () => exportBackup(),
  exportRevenueCsv: () => exportRevenueCsv(),
  focusPassword: () => $('authPass').focus(),
  importBackup: (el, event) => importBackup(event),
  logout: () => logout(),
  maskCpfInput: el => maskCpfInput(el),
  moveStock: () => moveStock(),
  onAuthIdInput: el => onAuthIdInput(el),
  onPlanChange: () => onPlanChange(),
  onRegPhoto: (el, event) => onRegPhoto(event),
  openLogin: () => openLogin(),
  openProfWhatsApp: el => openProfWhatsApp(el.dataset.arg, el.dataset.plan),
  openRegister: () => openRegister(''),
  parabenizar: el => parabenizar(el.dataset.arg),
  payFee: el => payFee(el.dataset.arg),
  registerAttendance: () => registerAttendance(),
  removeAttendance: el => removeAttendance(el.dataset.arg),
  renderBirthdays: () => renderBirthdays(),
  renderDailyClosing: () => renderDailyClosing(),
  renderFinance: () => renderFinance(),
  renderTrainings: () => renderTrainings(),
  resetAccess: el => resetAccess(el.dataset.arg),
  resetProductForm: () => resetProductForm(),
  resetStudentForm: () => resetStudentForm(),
  saveAbout: () => saveAbout(),
  savePlans: () => savePlans(),
  saveProduct: () => saveProduct(),
  saveRegistration: () => saveRegistration(),
  saveSettings: () => saveSettings(),
  saveStudent: () => saveStudent(),
  sellProduct: () => sellProduct(),
  studentLogout: () => studentLogout(),
  studentWhatsApp: () => studentWhatsApp(),
  switchTab: el => switchTab(el.dataset.arg),
  toggleEditAbout: () => toggleEditAbout(),
  updateRegPlanInfo: () => updateRegPlanInfo(),
  uploadProfPhoto: (el, event) => uploadProfPhoto(event, Number(el.dataset.arg)),
};

function runAction(type, event) {
  const el = event.target.closest(`[data-${type}]`);
  if (el) ACTIONS[el.dataset[type]](el, event);
}
['click', 'change', 'input'].forEach(type => document.addEventListener(type, event => runAction(type, event)));
document.addEventListener('keydown', event => {
  if (event.key === 'Enter') runAction('enter', event);
});
