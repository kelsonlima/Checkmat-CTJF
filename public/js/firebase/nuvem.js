// Login (Google ou login e senha) e banco de dados (Firestore).
// Nada do sistema fica salvo no navegador. Quem protege os dados é firestore.rules.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { initializeAuth, getAuth, browserLocalPersistence, inMemoryPersistence, browserPopupRedirectResolver, GoogleAuthProvider, EmailAuthProvider, signInWithPopup, linkWithPopup, linkWithCredential,
  signInWithEmailAndPassword, sendPasswordResetEmail, createUserWithEmailAndPassword, deleteUser, signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, doc, getDoc, getDocs, collection, query, where, onSnapshot, writeBatch, runTransaction } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig } from './config.js';

const app = initializeApp(firebaseConfig);
// Sessão só na memória: fechar ou recarregar a página sai da conta.
const auth = initializeAuth(app, { persistence: browserLocalPersistence, popupRedirectResolver: browserPopupRedirectResolver });
const db = getFirestore(app);
const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: 'select_account' });
// O Firebase exige e-mail; o aluno digita só o login.
// Domínio do próprio projeto Firebase; não depende de um domínio externo.
const emailDe = login => `${login}@checkmat-ctjf.firebaseapp.com`;
// Compatibilidade com contas criadas antes da migração para o domínio do projeto.
const emailDeAntigo = login => `${login}@aluno.checkmat-ctjf.app`;

// nome no estado -> [coleção no banco, ordem da lista (1 = antigos primeiro)]
const LISTAS = { students: ['alunos', 1], products: ['products', 1], attendance: ['attendance', -1],
  payments: ['payments', -1], sales: ['sales', -1], stockMoves: ['stockMoves', -1] };
const SITE = () => doc(db, 'publico', 'site');
const navegadorInterno = /WhatsApp|FBAN|FBAV|Instagram|CriOS.*GSA|; wv\)/i.test(navigator.userAgent);
const sessaoDisponivel = (() => {
  try {
    const chave = '__checkmat_auth__';
    sessionStorage.setItem(chave, '1');
    sessionStorage.removeItem(chave);
    return true;
  } catch { return false; }
})();

const ERROS = {
  'auth/invalid-credential': 'Login ou senha inválidos.',
  'auth/missing-email': 'Informe um e-mail válido antes de continuar.',
  'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos.',
  'auth/email-already-in-use': 'Este login já está em uso. Escolha outro.',
  'auth/popup-closed-by-user': 'Login cancelado.',
  'auth/cancelled-popup-request': 'Login cancelado.',
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere pop-ups para este site.',
  'auth/unauthorized-domain': 'Este endereço não está autorizado no Firebase (Authentication > Settings > Authorized domains).',
  'auth/operation-not-allowed': 'Ative este tipo de login no Firebase (Authentication > Sign-in method).',
  'auth/credential-already-in-use': 'Essa conta Google já está em outro cadastro.'
};
const mensagem = e => e?.message === 'offline'
  ? 'Sem conexão com a internet. Nada foi salvo.'
  : ERROS[e?.code] || `Não foi possível concluir (${e?.code || e?.message || 'erro desconhecido'}).`;

const copia = v => JSON.parse(JSON.stringify(v));
const semSenha = x => { const d = copia(x); delete d.passHash; delete d.passSalt; delete d.enviadoNuvem; return d; };
const numeroDoId = id => Number(String(id).replace(/\D/g, '')) || 0;
const podeGravar = () => navigator.onLine !== false;

let base = null; // o que o banco já tem; só existe com o administrador logado
let paradas = [];

/* ---------- dados públicos (texto, planos, contato) ---------- */
function aplicarSite(dados) {
  if (!dados) return;
  state = normalizeState({ ...state, about: dados.about, settings: dados.settings });
}
const sitePublico = () => JSON.stringify({ about: state.about, settings: state.settings });
const carregouSite = getDoc(SITE()).then(s => { aplicarSite(s.data()); renderAll(); })
  .catch(e => console.warn('Não foi possível ler os dados do site:', e.code || e));

/* ---------- painel do professor ---------- */
async function ehAdmin(user) {
  if (!user.emailVerified) return false;
  try { return (await getDoc(doc(db, 'admins', user.email))).exists(); } catch { return false; }
}

// Carrega tudo e continua acompanhando (matrículas novas aparecem sozinhas).
async function carregarPainel() {
  await carregouSite;
  const site = await getDoc(SITE());
  state = normalizeState(null);
  aplicarSite(site.data());
  base = { site: site.exists() ? sitePublico() : '' };
  await Promise.all(Object.entries(LISTAS).map(([chave, [colecao, ordem]]) => new Promise((pronto, falhou) => {
    paradas.push(onSnapshot(collection(db, colecao), snap => {
      const itens = snap.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => ordem * (numeroDoId(a.id) - numeroDoId(b.id)));
      state = normalizeState({ ...state, [chave]: itens });
      base[chave] = new Map(state[chave].map(x => [x.id, JSON.stringify(semSenha(x))]));
      if (isAdmin) renderAll({ preserveInput: true });
      pronto();
    }, falhou));
  })));
}

// Grava só o que mudou desde a última leitura.
function salvar() {
  if (!base || !isAdmin) return Promise.resolve();
  if (!podeGravar()) {
    const error = new Error('offline');
    alert(mensagem(error));
    return Promise.reject(error);
  }
  const ops = [];
  const nextBase = {};
  let nextSite = base.site;
  if (sitePublico() !== base.site) {
    nextSite = sitePublico();
    ops.push(['set', SITE(), JSON.parse(nextSite)]);
  }
  for (const [chave, [colecao]] of Object.entries(LISTAS)) {
    const antes = base[chave] || new Map(), agora = new Map();
    for (const item of state[chave]) {
      item.id ||= 'x_' + Date.now() + Math.floor(Math.random() * 1000);
      const dados = semSenha(item), texto = JSON.stringify(dados);
      agora.set(item.id, texto);
      if (antes.get(item.id) === texto) continue;
      ops.push(['set', doc(db, colecao, item.id), dados]);
      if (chave === 'students') {
        const loginAntigo = antes.has(item.id) ? JSON.parse(antes.get(item.id)).login : '';
        if (loginAntigo && loginAntigo !== item.login) ops.push(['delete', doc(db, 'loginAliases', loginAntigo)]);
        if (item.login) ops.push(['set', doc(db, 'loginAliases', item.login), { uid: item.authUid || item.id, email: item.email || emailDe(item.login) }]);
      }
    }
    for (const [id, texto] of antes) {
      if (agora.has(id)) continue;
      const removido = JSON.parse(texto);
      ops.push(['delete', doc(db, colecao, id)]);
      const login = chave === 'students' && removido.login;
      // Ao excluir o aluno, libera o login para uma nova matrícula.
      if (login && !state.students.some(s => s.login === login)) ops.push(['delete', doc(db, 'loginAliases', login)]);
    }
    nextBase[chave] = agora;
  }
  return gravar(ops).then(() => {
    base.site = nextSite;
    Object.assign(base, nextBase);
  }).catch(e => {
    alert('Não foi possível salvar na nuvem: ' + mensagem(e));
    throw e;
  });
}
async function gravar(ops) {
  for (let i = 0; i < ops.length; i += 400) {
    const lote = writeBatch(db);
    ops.slice(i, i + 400).forEach(([tipo, ref, dados]) => (tipo === 'set' ? lote.set(ref, dados) : lote.delete(ref)));
    await lote.commit();
  }
}

async function registrarVenda(productId, qty, method) {
  if (!podeGravar()) throw new Error('Sem conexão com a internet. A venda não foi registrada.');
  const productRef = doc(db, 'products', productId);
  const saleRef = doc(db, 'sales', 'v_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8));
  const moveRef = doc(db, 'stockMoves', 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8));
  const date = todayISO();
  await runTransaction(db, async tx => {
    const snap = await tx.get(productRef);
    if (!snap.exists()) throw new Error('Bebida não encontrada. Atualize o painel.');
    const p = snap.data();
    const estoque = Math.max(0, Number(p.qty) || 0);
    if (qty > estoque) throw new Error(`Estoque alterado em outro aparelho: restam ${estoque} unidade(s). Atualize e tente novamente.`);
    tx.update(productRef, { qty: estoque - qty });
    tx.set(saleRef, { date, productId, name: String(p.name || ''), qty, unitPrice: Number(p.price) || 0, unitCost: Number(p.cost) || 0, total: qty * (Number(p.price) || 0), method });
    tx.set(moveRef, { date, productId, name: String(p.name || ''), type: 'venda', qty, note: `${money(qty * (Number(p.price) || 0))} — ${method}` });
  });
}

// Passa para a nuvem o que a versão antiga deixou neste aparelho, e só então apaga daqui.
async function migrar() {
  let antigo = null;
  try { antigo = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch {}
  const enviados = await getDocs(collection(db, 'matriculas')); // matrículas enviadas pela versão anterior
  if (!antigo && enviados.empty) return;
  if (!confirm('Há dados da versão anterior. Enviar para a nuvem agora?')) return;
  const velho = normalizeState(antigo || {});
  if (!antigo) Object.keys(LISTAS).forEach(c => (velho[c] = []));
  const exemplos = ['s1', 's2', 'a1', 'p1'];
  if (antigo && !base.site) { state.about = velho.about; state.settings = velho.settings; }
  velho.students.push(...enviados.docs.map(d => ({ ...d.data(), id: d.id })));
  for (const chave of Object.keys(LISTAS)) {
    for (const item of velho[chave]) {
      if (exemplos.includes(item.id) || state[chave].some(x => x.id === item.id)) continue;
      const dados = semSenha(item);
      delete dados.googleUid; // o acesso é refeito pelo botão "Definir senha" ou pelo Google
      state[chave].push(dados);
    }
  }
  state = normalizeState(state);
  await salvar();
  await gravar(enviados.docs.map(d => ['delete', d.ref]));
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem('checkmat_freio');
  renderAll();
}

/* ---------- aluno ---------- */
async function abrirAluno(user) {
  const snap = await getDocs(query(collection(db, 'alunos'), where('authUid', '==', user.uid)));
  if (snap.empty) return false;
  await carregouSite;
  state = normalizeState({ ...state, students: snap.docs.map(d => ({ ...d.data(), id: d.id })) });
  showStudentScreen(state.students[0].id, false);
  return true;
}

window.nuvem = {
  salvar: () => salvar(),
  podeGravar,
  registrarVenda,
  enviarResetSenha: email => {
    const alvo = String(email || '').trim();
    if (!/^\S+@\S+\.\S+$/.test(alvo)) return Promise.reject(new Error('Informe um e-mail válido para redefinir a senha.'));
    return sendPasswordResetEmail(auth, alvo);
  },
  emailDoLogin: async login => {
    const alias = await getDoc(doc(db, 'loginAliases', normalizeLogin(login)));
    return alias.exists() ? alias.data().email : '';
  },
  encerrarAcesso: () => Promise.resolve(),
  temGoogle: () => !!auth.currentUser?.providerData.some(p => p.providerId === 'google.com'),
  sair: () => signOut(auth).catch(console.error).finally(() => location.reload()),

  async entrarGoogle() {
    setAuthMsg('');
    if (navegadorInterno || !sessaoDisponivel) {
      setAuthMsg('Para entrar com Google, abra o site no Safari ou Chrome. O navegador interno do WhatsApp não mantém a sessão do Google.');
      return;
    }
    try {
      const { user } = await signInWithPopup(auth, google);
      if (await ehAdmin(user)) {
        await carregarPainel();
        enterApp();
        await migrar();
        return await salvar(); // no primeiro acesso, cria os dados públicos do site
      }
      if (await abrirAluno(user)) return;
      openRegister('', {
        google: { uid: user.uid, email: user.email, name: user.displayName || '' },
        note: `Conta ${user.email} conectada. Complete sua matrícula.`
      });
    } catch (e) {
      console.error(e);
      setAuthMsg(mensagem(e));
    }
  },

  async entrarSenha(login, senha) {
    try {
      const alias = await getDoc(doc(db, 'loginAliases', login));
      const candidatos = [
        alias.exists() ? alias.data().email : '',
        login.includes('@') ? login : emailDe(login),
        login.includes('@') ? '' : emailDeAntigo(login)
      ].filter((email, index, lista) => email && lista.indexOf(email) === index);
      let ultimoErro;
      for (const email of candidatos) {
        try {
          const { user } = await signInWithEmailAndPassword(auth, email, senha);
          if (!(await abrirAluno(user))) setAuthMsg('Cadastro não encontrado. Fale com o professor.');
          return;
        } catch (e) {
          ultimoErro = e;
          if (e?.code !== 'auth/invalid-credential' && e?.code !== 'auth/user-not-found') throw e;
        }
      }
      throw ultimoErro;
    } catch (e) {
      console.error(e);
      setAuthMsg(mensagem(e));
    }
  },

  // Cria a conta (se não for Google) e o cadastro. Devolve o id ou lança o texto do erro.
  async matricular(dados, senha) {
    let user = auth.currentUser, criada = false;
    try {
      const emailRecuperacao = String(dados.recoveryEmail || '').trim().toLowerCase();
      const emailGoogle = String(user?.email || dados.email || '').trim().toLowerCase();
      if (!user && !senha) throw new Error('A sessão expirou. Reabra a matrícula e tente novamente.');
      if (senha && !user?.providerData.some(p => p.providerId === 'google.com') && !/^\S+@\S+\.\S+$/.test(emailRecuperacao)) {
        throw new Error('Informe um e-mail válido antes de criar a senha.');
      }
      const alias = await getDoc(doc(db, 'loginAliases', normalizeLogin(dados.login)));
      if (alias.exists()) throw new Error('Este login já está cadastrado. Escolha outro login.');
      if (senha && user?.providerData.some(p => p.providerId === 'google.com')) {
        if (String(dados.email || '').toLowerCase() !== String(user.email || '').toLowerCase()) {
          throw new Error('Para vincular uma senha à conta Google, mantenha o e-mail da conta Google no campo E-mail.');
        }
        await linkWithCredential(user, EmailAuthProvider.credential(user.email, senha));
      } else if (senha) {
        const email = emailRecuperacao || emailDe(dados.login);
        ({ user } = await createUserWithEmailAndPassword(auth, email, senha));
        criada = true;
        dados.loginConta = dados.login;
      }
      const aluno = { ...dados, authUid: user.uid, email: senha ? (emailGoogle || emailRecuperacao || emailDe(dados.login)) : emailGoogle };
      await gravar([
        ['set', doc(db, 'alunos', user.uid), aluno],
        ['set', doc(db, 'loginAliases', aluno.login), { uid: user.uid, email: aluno.email }]
      ]);
      state = normalizeState({ ...state, students: [{ ...aluno, id: user.uid }] });
      return user.uid;
    } catch (e) {
      console.error(e);
      if (criada) await deleteUser(user).catch(console.error);
      throw new Error(e.code === 'permission-denied'
        ? 'O servidor recusou a matrícula. Atualize a página e tente novamente; se persistir, o CPF ou o login pode já estar em uso.'
        : mensagem(e));
    }
  },

  async vincularGoogle() {
    try {
      await linkWithPopup(auth.currentUser, google);
      alert('Conta Google vinculada.');
      renderStudentScreen(false);
    } catch (e) {
      console.error(e);
      alert(mensagem(e));
    }
  },

  // O professor cria o acesso de um aluno sem sair da própria conta.
  async criarAcesso(login, senha) {
    const outro = getAuth(initializeApp(firebaseConfig, 'acesso-' + Date.now()));
    await outro.setPersistence(inMemoryPersistence);
    try {
      const { user } = await createUserWithEmailAndPassword(outro, emailDe(login), senha);
      return user.uid;
    } catch (e) {
      throw new Error(e.code === 'auth/email-already-in-use'
        ? `Já existe uma conta com este login. Apague ${emailDe(login)} em Authentication > Users no Firebase e tente de novo.`
        : mensagem(e));
    } finally {
      await signOut(outro).catch(() => {});
    }
  }
};
