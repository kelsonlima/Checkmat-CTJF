/* ===== Planos, configurações e backup ===== */

/* ---------- configurações / backup ---------- */
function saveSettings() {
  const wa = $('cfgWhatsapp').value.trim();
  const digits = wa.replace(/\D/g, '');
  if (wa && (digits.length < 10 || digits.length > 13)) return alert('Informe o WhatsApp com DDD, por exemplo (83) 99999-9999.');
  state.settings.whatsapp = wa;
  state.settings.pixKey = $('cfgPix').value.trim();
  saveState();
  alert('Configurações salvas.');
}
function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `checkmat-ctjf-backup-${todayISO()}.json`;
  a.click();
}
function importBackup(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      state = normalizeState(JSON.parse(reader.result));
      saveState();
      alert('Backup importado com sucesso.');
    } catch {
      alert('Arquivo JSON inválido.');
    }
  };
  reader.readAsText(file);
}

function renderPlans() {
  $('plansEditor').innerHTML = Object.entries(PLANS).map(([key, pl]) => {
    const count = state.students.filter(s => s.plan === key && s.status !== 'Cancelada').length;
    return `<div class="subpanel">
      <span class="tag">${pl.label}</span>
      <label class="u-mt-10 field"><span>Valor mensal (R$)</span>
        <input id="plan_${key}" type="number" min="0" step="0.01" value="${state.settings.plans[key]}" /></label>
      <label class="u-mt-10 field"><span>O que inclui (um item por linha)</span>
        <textarea id="feat_${key}" rows="5">${esc((state.settings.planFeatures[key] || []).join('\n'))}</textarea></label>
      <small class="muted">${count} aluno(s) neste plano</small>
    </div>`;
  }).join('');
}
function savePlans() {
  const next = {}, feats = {};
  for (const key of Object.keys(PLANS)) {
    const v = Number($('plan_' + key).value);
    if (!(v >= 0) || $('plan_' + key).value === '') return alert(`Informe um valor válido para o plano ${PLANS[key].label}.`);
    next[key] = Math.round(v * 100) / 100;
    const list = $('feat_' + key).value.split('\n').map(x => x.trim()).filter(Boolean);
    if (!list.length) return alert(`Descreva o que o plano ${PLANS[key].label} inclui.`);
    feats[key] = list;
  }
  const apply = $('plApplyAll').checked;
  const affected = apply ? state.students.filter(s => s.status !== 'Cancelada' && next[s.plan] !== undefined && s.fee !== next[s.plan]) : [];
  if (affected.length && !confirm(`Isso altera a mensalidade de ${affected.length} aluno(s). Continuar?`)) return;
  state.settings.plans = next;
  state.settings.planFeatures = feats;
  affected.forEach(s => { s.fee = next[s.plan]; });
  $('plApplyAll').checked = false;
  saveState();
  alert('Planos salvos.');
}

function renderSettings() {
  $('cfgWhatsapp').value = state.settings.whatsapp;
  $('cfgPix').value = state.settings.pixKey;
}
