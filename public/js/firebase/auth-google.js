// Login com Google (Firebase Authentication).
// Os demais arquivos do site são scripts comuns; este é um módulo e usa as funções globais deles.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { initializeAuth, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, doc, getDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig, adminEmails } from './config.js';

const app = initializeApp(firebaseConfig);
// Persistência local é necessária para o Firebase restaurar o usuário após o redirecionamento.
const auth = initializeAuth(app, { persistence: browserLocalPersistence, popupRedirectResolver: browserPopupRedirectResolver });
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

const ERROS = {
  'auth/popup-closed-by-user': 'Login cancelado.',
  'auth/cancelled-popup-request': 'Login cancelado.',
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere pop-ups para este site.',
  'auth/user-cancelled': 'Login cancelado.',
  'auth/web-storage-unsupported': 'Seu navegador bloqueou o armazenamento necessário para autenticação.',
  'auth/unauthorized-domain': 'Este endereço não está autorizado no Firebase (Authentication > Settings > Authorized domains).',
  'auth/operation-not-allowed': 'Ative o provedor Google no Firebase (Authentication > Sign-in method).'
};
const mensagem = e => ERROS[e?.code] || `Não foi possível entrar com o Google (${e?.code || 'erro desconhecido'}).`;

// Administrador = e-mail listado em config.js, ou documento em admins/<e-mail> no Firestore.
// Se o banco recusar ou não responder, a pessoa continua entrando como aluno.
async function ehAdmin(user) {
  const email = String(user.email || '').trim().toLowerCase();
  if (adminEmails.some(e => e.trim().toLowerCase() === email)) return true;
  try {
    return (await getDoc(doc(db, 'admins', user.email))).exists();
  } catch (e) {
    console.warn('Não foi possível consultar os administradores no Firestore:', e.code || e);
    return false;
  }
}

let handledGoogleUid = '';

window.googleSignOut = () => {
  handledGoogleUid = '';
  if (auth.currentUser) signOut(auth).catch(console.error);
};

async function handleGoogleUser(user) {
  if (handledGoogleUid === user.uid) return;
  handledGoogleUid = user.uid;
  if (await ehAdmin(user)) return enterApp();
  const aluno = state.students.find(s => s.googleUid === user.uid);
  if (aluno) return showStudentScreen(aluno.id, false);
  openRegister('', {
    google: { uid: user.uid, email: user.email, name: user.displayName || '' },
    note: `Conta ${user.email} conectada. Complete sua matrícula.`
  });
}

window.googleLogin = async () => {
  setAuthMsg('');
  handledGoogleUid = '';
  try {
    await signInWithRedirect(auth, provider);
  } catch (e) {
    console.error(e);
    window.googleSignOut();
    setAuthMsg(mensagem(e));
  }
};

onAuthStateChanged(auth, user => {
  if (user) handleGoogleUser(user).catch(e => {
    console.error(e);
    setAuthMsg(mensagem(e));
  });
});

async function processRedirectResult() {
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      setAuthMsg('');
      await handleGoogleUser(result.user);
    }
  } catch (e) {
    console.error(e);
    window.googleSignOut();
    setAuthMsg(mensagem(e));
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', processRedirectResult, { once: true });
} else {
  processRedirectResult();
}

// Aluno que já entrava com login e senha passa a poder entrar com o Google.
window.googleLink = async () => {
  const id = currentStudentId;
  try {
    const { user } = await signInWithPopup(auth, provider);
    const aluno = state.students.find(s => s.id === id);
    if (!aluno || currentStudentId !== id) return;
    if (state.students.some(s => s.googleUid === user.uid)) return alert('Essa conta Google já está vinculada a outro aluno.');
    Object.assign(aluno, { googleUid: user.uid, email: user.email });
    saveState();
    alert('Conta Google vinculada.');
  } catch (e) {
    console.error(e);
    alert(mensagem(e));
  } finally {
    window.googleSignOut();
  }
};
