/* ===== Constantes do sistema ===== */

/* =====================================================================
   CHECKMAT CTJF — Sistema de gestão (versão local, dados no localStorage)
   ===================================================================== */
const STORAGE_KEY = 'checkmat_ctjf_v1';
const BELTS = ['Branca', 'Azul', 'Roxa', 'Marrom', 'Preta'];
// Kids: 15 anos ou menos. Adulto: 16 anos ou mais.
const KIDS_BELTS = [
  'Branca',
  'Cinza e branca',
  'Cinza',
  'Cinza e preta',
  'Amarela e branca',
  'Amarela',
  'Amarela e preta',
  'Laranja e branca',
  'Laranja',
  'Laranja e preta',
  'Verde e branca',
  'Verde',
  'Verde e preta'
];
const ALL_BELTS = [
  ...KIDS_BELTS,
  ...BELTS.filter(belt => belt !== 'Branca')
];
const KIDS_MAX_AGE = 15;
const PLANS = {
  basico:   { label: 'Básico',   months: 1 },
  gold:     { label: 'Gold',     months: 1 },
  diamante: { label: 'Diamante', months: 1 }
};
// nomes de planos antigos (aparecem só em pagamentos já registrados)
const LEGACY_PLAN_LABELS = { mensal: 'Mensal', trimestral: 'Trimestral', semestral: 'Semestral' };
const planLabel = k => PLANS[k]?.label || LEGACY_PLAN_LABELS[k] || '-';
const DEFAULT_PLAN_PRICES = { basico: 75, gold: 80, diamante: 115 };
const DEFAULT_PLAN_FEATURES = {
  basico: ['Apenas Jiu-Jitsu'],
  gold: ['Jiu-Jitsu', 'Treino com pesos', 'Horários separados'],
  diamante: ['Tudo do Básico e do Gold', 'Horários separados exclusivos', 'Treino físico', 'Treinos e planilhas específicos para a sua evolução']
};
const METHODS = ['Pix', 'Cartão', 'Dinheiro'];
const WA_MESSAGE = 'Olá, professor Jardson! Tudo bem? Tenho interesse em me matricular na Checkmat CTJF e gostaria de saber mais sobre os planos, valores, horários das aulas e como funciona a matrícula. Poderia me passar essas informações, por favor?';
const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
