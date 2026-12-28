/* ===== Dados e localStorage ===== */

/* ---------- estado ---------- */
const defaultState = () => ({
  about: `Somos uma escola de artes marciais comprometida com a transformação positiva de vidas, promovendo o desenvolvimento pessoal, a disciplina e experiências enriquecedoras por meio do esporte.

Atualmente, oferecemos aulas de duas modalidades: Muay Thai e Jiu-Jitsu, representando, nesta última, uma das maiores equipes do cenário mundial, a Checkmat.

Somos uma equipe devidamente legalizada e filiada às principais federações das modalidades, garantindo compromisso, organização e seriedade em nossas atividades.

Contamos com unidades nos municípios de Rio Tinto, Mataraca e Marcação, levando o ensino das artes marciais e seus valores a diferentes comunidades.`,
  settings: {
    whatsapp: '(83) 99676-9267',
    pixKey: '',
    plans: { ...DEFAULT_PLAN_PRICES },
    planFeatures: JSON.parse(JSON.stringify(DEFAULT_PLAN_FEATURES))
  },
  students: [],
  attendance: [],
  payments: [],
  products: [],
  sales: [],
  stockMoves: []
});

// Garante que dados antigos (versão anterior) ou backups importados tenham todos os campos novos
function normalizeState(raw) {
  raw = raw && typeof raw === 'object' ? raw : {};
  const base = defaultState();
  // só as chaves conhecidas; o resto do backup é descartado
  const s = { ...base };
  for (const k of Object.keys(base)) if (Object.hasOwn(raw, k)) s[k] = raw[k];
  const oldAbout = 'A Checkmat CTJF é uma equipe dedicada ao ensino técnico, disciplinado e competitivo do Jiu-Jitsu. Formamos atletas e cidadãos com acompanhamento individual de evolução, controle de frequência, sistema de 70 aulas por graduação e gestão transparente.';
  if (raw.about === oldAbout) s.about = base.about;
  const rs = raw.settings || {};
  s.settings = {
    whatsapp: typeof rs.whatsapp === 'string' ? rs.whatsapp : base.settings.whatsapp,
    pixKey: typeof rs.pixKey === 'string' ? rs.pixKey : base.settings.pixKey,
    plans: {},
    planFeatures: {}
  };
  for (const key of Object.keys(PLANS)) {
    s.settings.plans[key] = typeof (rs.plans || {})[key] === 'number' ? rs.plans[key] : base.settings.plans[key];
    const f = (rs.planFeatures || {})[key];
    s.settings.planFeatures[key] = Array.isArray(f) && f.length
      ? f.map(String).map(feature => feature === 'Apenas Jiu-Jitsu' ? 'Jiu Jitsu' : feature)
      : base.settings.planFeatures[key];
  }
  delete s.auth; // a antiga senha do administrador não é mais usada
  delete s.profs;
  delete s.profPhoto;
  const arr = v => (Array.isArray(v) ? v : []);
  // Números e datas vindos do banco ou de um backup nunca entram como texto livre na tela.
  const num = (v, padrao = 0) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : padrao);
  const data = v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  const mes = v => (/^\d{4}-\d{2}$/.test(v) ? v : '');

  s.students = arr(s.students).map(st => ({
    phone: '', birthDate: '', plan: 'basico', history: [], classes: 0, degrees: 0, face: null, status: 'Ativa', fee: 0, dueDay: 10, belt: 'Branca',
    login: '', cpf: '', passHash: '', passSalt: '', photo: '', preferredMethod: '',
    ...st,
    id: safeId(st.id),
    login: normalizeLogin(st.login || loginFromName(st.name)),
    plan: PLANS[st.plan] ? st.plan : 'basico', // planos antigos (mensal etc.) passam para o Básico, mantendo o valor
    degrees: Math.min(st.belt === 'Preta' ? 6 : 4, Math.max(0, Number(st.degrees) || 0)),
    paidUntilYm: mes(st.paidUntilYm ?? st.lastPaidYm),
    name: String(st.name ?? ''),
    birthDate: data(st.birthDate),
    classes: Math.floor(num(st.classes)),
    fee: num(st.fee),
    dueDay: Math.min(28, Math.max(1, Math.floor(num(st.dueDay, 10)) || 10)),
    history: arr(st.history).map(String)
  }));
  s.attendance = arr(s.attendance).map(a => ({ ...a, date: data(a.date), studentId: safeId(a.studentId) }));
  s.payments = arr(s.payments).map(p => ({ method: 'Não informado', plan: 'basico', months: 1, ...p, date: data(p.date), amount: num(p.amount), coveredUntil: mes(p.coveredUntil), studentId: safeId(p.studentId) }));
  s.products = arr(s.products).map(p => ({ ...p, qty: num(p.qty), minQty: num(p.minQty), cost: num(p.cost), price: num(p.price), id: safeId(p.id) }));
  s.sales = arr(s.sales).map(x => ({ ...x, date: data(x.date), qty: num(x.qty), total: num(x.total), productId: safeId(x.productId) }));
  s.stockMoves = arr(s.stockMoves).map(x => ({ ...x, date: data(x.date), qty: num(x.qty), productId: safeId(x.productId) }));
  return s;
}

let state = normalizeState(null); // os dados vêm do Firestore (js/firebase/nuvem.js)
let isAdmin = false; // só vira true após login válido

function saveState() {
  const before = normalizeState(JSON.parse(JSON.stringify(state)));
  renderAll();
  return Promise.resolve(window.nuvem?.salvar()).then(() => true).catch(() => {
    state = before;
    renderAll();
    return false;
  });
}
