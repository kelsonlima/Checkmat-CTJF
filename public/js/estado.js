/* ===== Dados e localStorage ===== */

/* ---------- estado ---------- */
const defaultState = () => ({
  about: `Somos uma escola de artes marciais comprometida com a transformação positiva de vidas, promovendo o desenvolvimento pessoal, a disciplina e experiências enriquecedoras por meio do esporte.

Atualmente, oferecemos aulas de duas modalidades: Muay Thai e Jiu-Jitsu, representando, nesta última, uma das maiores equipes do cenário mundial, a Checkmat.

Somos uma equipe devidamente legalizada e filiada às principais federações das modalidades, garantindo compromisso, organização e seriedade em nossas atividades.

Contamos com unidades nos municípios de Rio Tinto, Mataraca e Marcação, levando o ensino das artes marciais e seus valores a diferentes comunidades.`,
  profs: [
    { id: 'jardson', name: 'Prof. Jardson', photo: null },
    { id: 'esau', name: 'Prof. Esau', photo: null }
  ],
  settings: {
    whatsapp: '(83) 99676-9267',
    pixKey: '',
    plans: { ...DEFAULT_PLAN_PRICES },
    planFeatures: JSON.parse(JSON.stringify(DEFAULT_PLAN_FEATURES))
  },
  students: [
    { id: 's1', name: 'Lucas Almeida', phone: '(83) 99999-0001', birthDate: '', belt: 'Azul', status: 'Ativa', plan: 'basico', fee: 75, dueDay: 10, classes: 54, degrees: 0, paidUntilYm: '2026-12', history: ['Azul (inicial)'] },
    { id: 's2', name: 'Marina Costa', phone: '(83) 99999-0002', birthDate: '', belt: 'Branca', status: 'Ativa', plan: 'basico', fee: 75, dueDay: 5, classes: 70, degrees: 0, paidUntilYm: '2026-11', history: ['Branca (inicial)'] }
  ],
  attendance: [{ id: 'a1', date: '2026-12-18', studentId: 's1', belt: 'Azul' }],
  payments: [{ id: 'p1', date: '2026-12-09', studentId: 's1', amount: 75, method: 'Pix', plan: 'basico', months: 1, coveredUntil: '2026-12' }],
  products: [
    { id: 'b1', name: 'Água mineral 500ml', qty: 24, minQty: 6, cost: 1.5, price: 3 },
    { id: 'b2', name: 'Isotônico 500ml', qty: 12, minQty: 4, cost: 4, price: 7 }
  ],
  sales: [],
  stockMoves: []
});

// Garante que dados antigos (versão anterior) ou backups importados tenham todos os campos novos
function normalizeState(raw) {
  raw = raw && typeof raw === 'object' ? raw : {};
  const base = defaultState();
  const s = { ...base, ...raw };
  const oldAbout = 'A Checkmat CTJF é uma equipe dedicada ao ensino técnico, disciplinado e competitivo do Jiu-Jitsu. Formamos atletas e cidadãos com acompanhamento individual de evolução, controle de frequência, sistema de 70 aulas por graduação e gestão transparente.';
  if (raw.about === oldAbout) s.about = base.about;
  const rs = raw.settings || {};
  s.settings = { ...base.settings, ...rs, whatsapp: rs.whatsapp || base.settings.whatsapp, plans: {}, planFeatures: {} };
  for (const key of Object.keys(PLANS)) {
    s.settings.plans[key] = typeof (rs.plans || {})[key] === 'number' ? rs.plans[key] : base.settings.plans[key];
    const f = (rs.planFeatures || {})[key];
    s.settings.planFeatures[key] = Array.isArray(f) && f.length
      ? f.map(String).map(feature => feature === 'Apenas Jiu-Jitsu' ? 'Jiu Jitsu' : feature)
      : base.settings.planFeatures[key];
  }
  delete s.auth; // a antiga senha do administrador não é mais usada
  // fotos dos professores (a foto única da versão anterior vira a do Prof. Jardson)
  s.profs = base.profs.map((b, i) => ({
    ...b,
    photo: String(raw.profs?.[i]?.photo || (i === 0 ? raw.profPhoto : '') || '').startsWith('data:image/') ? (raw.profs?.[i]?.photo || raw.profPhoto) : null
  }));
  delete s.profPhoto;
  const arr = v => (Array.isArray(v) ? v : []);

  s.students = arr(s.students).map(st => ({
    phone: '', birthDate: '', plan: 'basico', history: [], classes: 0, degrees: 0, face: null, status: 'Ativa', fee: 0, dueDay: 10, belt: 'Branca',
    login: '', cpf: '', passHash: '', passSalt: '', photo: '', preferredMethod: '',
    ...st,
    id: safeId(st.id),
    login: normalizeLogin(st.login || loginFromName(st.name)),
    plan: PLANS[st.plan] ? st.plan : 'basico', // planos antigos (mensal etc.) passam para o Básico, mantendo o valor
    degrees: Math.min(st.belt === 'Preta' ? 6 : 4, Math.max(0, Number(st.degrees) || 0)),
    paidUntilYm: st.paidUntilYm ?? st.lastPaidYm ?? ''
  }));
  s.attendance = arr(s.attendance).map(a => ({ ...a, studentId: safeId(a.studentId) }));
  s.payments = arr(s.payments).map(p => ({ method: 'Não informado', plan: 'basico', months: 1, ...p, studentId: safeId(p.studentId) }));
  s.products = arr(s.products).map(p => ({ qty: 0, minQty: 0, cost: 0, price: 0, ...p, id: safeId(p.id) }));
  s.sales = arr(s.sales).map(x => ({ ...x, productId: safeId(x.productId) }));
  s.stockMoves = arr(s.stockMoves).map(x => ({ ...x, productId: safeId(x.productId) }));
  return s;
}

let state = loadState();
let isAdmin = false; // só vira true após login válido

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return normalizeState(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizeState(null);
  }
}
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    alert('Não foi possível salvar no navegador (armazenamento cheio ou bloqueado). Baixe um backup.');
  }
  renderAll();
}
