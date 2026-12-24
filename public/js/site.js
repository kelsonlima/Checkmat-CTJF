/* ===== Página inicial ===== */

/* ---------- landing / login ---------- */
async function uploadProfPhoto(e, index) {
  const file = e.target.files?.[0];
  if (!file || !state.profs[index]) return;
  try {
    state.profs[index].photo = await resizeImage(file, 900);
    saveState();
  } catch {
    alert('Não foi possível ler essa imagem. Tente outra foto.');
  }
  e.target.value = '';
}
function toggleEditAbout() {
  $('aboutInput').value = state.about;
  $('aboutEditor').classList.toggle('hidden');
}
function saveAbout() {
  state.about = $('aboutInput').value.trim() || state.about;
  $('aboutEditor').classList.add('hidden');
  saveState();
}

function openProfWhatsApp(kind, planKey) {
  const num = state.settings.whatsapp;
  if (!num) return alert('O contato do professor está sendo configurado. Tente novamente em breve.');
  let msg = 'Olá, professor! Gostaria de tirar algumas dúvidas sobre as aulas da Checkmat CTJF.';
  if (kind === 'matricula') msg = WA_MESSAGE;
  if (kind === 'plano' && PLANS[planKey]) {
    msg = `Olá, professor! Tenho interesse em me matricular na Checkmat CTJF no plano ${PLANS[planKey].label} (${money(state.settings.plans[planKey])}). Pode me passar mais informações?`;
  }
  openWa(num, msg);
}
function copyPix() {
  const key = state.settings.pixKey;
  if (!key) return;
  navigator.clipboard?.writeText(key).then(() => alert('Chave Pix copiada!'), () => alert('Copie manualmente: ' + key));
}

const studentOptions = (withAll, allLabel = 'Todos os alunos') =>
  (withAll ? `<option value="">${allLabel}</option>` : '') +
  state.students.map(s => `<option value="${esc(s.id)}">${esc(s.name)} (${esc(s.belt)})</option>`).join('');

function renderLanding() {
  // botão flutuante: abre a conversa com o número configurado (padrão: professor)
  const waHref = waLink(state.settings.whatsapp, WA_MESSAGE);
  if (waHref) $('waFloat').href = waHref;
  $('footerWa').textContent = state.settings.whatsapp || '';
  $('footerYear').textContent = new Date().getFullYear();
  $('aboutText').textContent = state.about;
  const defaultPhotos = ['assets/img/professor.webp', 'assets/img/professor-esau.webp'];
  state.profs.forEach((p, i) => {
    $('profImg' + i).src = p.photo || defaultPhotos[i];
    $('profName' + i).textContent = p.name;
  });

  const prices = state.settings.plans;
  $('plansGrid').innerHTML = Object.entries(PLANS).map(([key, pl]) => {
    const feats = state.settings.planFeatures[key] || [];
    return `<div class="plan-card ${key === 'diamante' ? 'featured' : ''}">
      ${key === 'diamante' ? '<span class="plan-ribbon">Mais completo</span>' : ''}
      <span class="tag">${pl.label}</span>
      <div class="plan-price">${money(prices[key])}<small>/mês</small></div>
      <ul class="plan-features">${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      <button class="u-mt-auto u-full btn-wa" data-click="openProfWhatsApp" data-arg="plano" data-plan="${key}">Quero este plano</button>
    </div>`;
  }).join('');

  $('pixInfo').innerHTML = state.settings.pixKey
    ? `Chave Pix: <strong>${esc(state.settings.pixKey)}</strong> <button class="btn-copy" data-click="copyPix">Copiar</button>`
    : '';
}
