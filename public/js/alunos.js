/* ===== Alunos e graduação ===== */

/* ---------- alunos ---------- */
function fillPlanSelects() {
  fillSelect('stPlan', Object.entries(PLANS).map(([k, p]) => `<option value="${k}">${p.label} — ${money(state.settings.plans[k])}</option>`).join(''));
}
function onPlanChange() {
  const plan = $('stPlan').value;
  $('stFee').value = state.settings.plans[plan] ?? 0;
}
function resetStudentForm() {
  ['stEditId', 'stName', 'stLogin', 'stPhone', 'stBirth', 'stCpf'].forEach(id => ($(id).value = ''));
  $('stModality').value = 'Jiu-Jitsu';
  syncBelts('stBelt', 'stBirth', 'Branca');
  $('stStatus').value = 'Ativa';
  fillPlanSelects();
  $('stPlan').value = 'basico';
  $('stFee').value = state.settings.plans.basico;
  $('stDueDay').value = 10;
}
function saveStudent() {
  const id = $('stEditId').value;
  const existing = id ? state.students.find(s => s.id === id) : null;
  const name = $('stName').value.trim();
  if (!name) return alert('Informe o nome do aluno.');
  const login = normalizeLogin($('stLogin').value);
  if (!loginValid($('stLogin').value)) return alert('Use de 3 a 30 letras ou números no login.');
  const cpf = onlyDigits($('stCpf').value);
  if (cpf && !cpfValid(cpf)) return alert('CPF inválido.');
  const loginChanged = !existing || existing.login !== login;
  if (loginChanged && state.students.some(s => s.login === login && s.id !== id)) return alert('Já existe um aluno com este login.');
  const fee = Number($('stFee').value);
  if (!Number.isFinite(fee) || fee < 0) return alert('A mensalidade não pode ser negativa.');
  const payload = {
    name,
    login,
    cpf,
    phone: $('stPhone').value.trim(),
    birthDate: $('stBirth').value,
    modality: $('stModality').value,
    belt: $('stBelt').value,
    status: $('stStatus').value,
    plan: $('stPlan').value,
    fee,
    dueDay: Math.min(28, Math.max(1, Number($('stDueDay').value) || 10))
  };
  if (id) {
    const st = state.students.find(s => s.id === id);
    if (st?.loginConta && st.loginConta !== login) return alert('O login deste aluno já tem senha criada e não pode mudar.');
    if (st) {
      if (st.belt !== payload.belt) { st.history.push(`${st.belt} → ${payload.belt}`); st.degrees = 0; }
      Object.assign(st, payload);
    }
  } else {
    state.students.push({ id: 's_' + Date.now(), ...payload, classes: 0, degrees: 0, paidUntilYm: '', registeredAt: todayISO(), history: [`${payload.belt} (cadastro)`] });
  }
  resetStudentForm();
  saveState();
}
function editStudent(id) {
  const st = state.students.find(s => s.id === id);
  if (!st) return;
  $('stEditId').value = st.id;
  $('stName').value = st.name;
  $('stLogin').value = st.login || loginFromName(st.name);
  $('stPhone').value = st.phone || '';
  $('stBirth').value = st.birthDate || '';
  $('stCpf').value = formatCpf(st.cpf);
  $('stModality').value = st.modality || 'Jiu-Jitsu';
  syncBelts('stBelt', 'stBirth', st.belt);
  $('stStatus').value = st.status;
  $('stPlan').value = st.plan;
  $('stFee').value = st.fee;
  $('stDueDay').value = st.dueDay;
  switchTab('students');
}
async function deleteStudent(id) {
  const st = state.students.find(s => s.id === id);
  if (!st || !confirm('Excluir este aluno e encerrar a conta de acesso?')) return;
  try {
    if (st.authUid) await window.nuvem?.encerrarAcesso(st.authUid);
    state.students = state.students.filter(s => s.id !== id);
    await saveState();
  } catch (e) {
    alert(e.message || 'Não foi possível encerrar a conta de acesso. O aluno não foi excluído.');
  }
}
async function resetAccess(id) {
  const st = state.students.find(s => s.id === id);
  if (!st) return;
  if (!loginValid(st.login)) return alert('Cadastre o login do aluno antes de liberar o acesso.');
  if (st.authUid) {
    if (!confirm(`Enviar um link de redefinição para ${st.name}?`)) return;
    try {
      const email = st.recoveryEmail || st.email;
      if (!email || email.endsWith('@checkmat-ctjf.firebaseapp.com')) {
        return alert('Este aluno não tem e-mail de recuperação cadastrado. Use Authentication > Users no Firebase para redefinir manualmente.');
      }
      await window.nuvem.enviarResetSenha(email);
      return alert(`Link de redefinição enviado para ${email}.`);
    } catch (e) {
      return alert(e?.code === 'auth/user-not-found' ? 'Não existe uma conta de autenticação para este e-mail.' : (e.message || 'Não foi possível enviar o link de redefinição.'));
    }
  }
  if (st.authUid && !confirm(`Enviar um link de redefinição para ${st.name}?`)) return;
  const senha = prompt(`Senha provisória para ${st.name} (login: ${st.login}), mínimo 6 caracteres:`);
  if (senha === null) return;
  if (senha.length < 6) return alert('A senha precisa ter pelo menos 6 caracteres.');
  try {
    if (st.authUid) {
      const email = st.recoveryEmail || st.email;
      if (!email || email.endsWith('@checkmat-ctjf.firebaseapp.com')) {
        return alert('Este aluno não tem e-mail de recuperação cadastrado. Use Authentication > Users no Firebase para redefinir manualmente.');
      }
      await window.nuvem.enviarResetSenha(email);
      return alert(`Link de redefinição enviado para ${email}.`);
    }
    const uid = await window.nuvem.criarAcesso(st.login, senha);
    const atual = state.students.find(s => s.id === id);
    Object.assign(atual, { authUid: uid, loginConta: atual.login });
    saveState();
    alert('Acesso criado.');
  } catch (e) {
    const code = String(e?.code || '').toLowerCase();
    const text = String(e?.message || '').toLowerCase();
    alert(code === 'auth/user-not-found' ? 'Não existe uma conta de autenticação para este e-mail.'
      : (e.message || 'Não foi possível enviar o link de redefinição.'));
  }
}
// O professor dá o grau quando quiser, sem esperar as 70 aulas.
function addDegree(id) {
  const st = state.students.find(s => s.id === id);
  if (!st) return;
  const next = degreesOf(st) + 1;
  if (next > maxDegrees(st.belt)) return alert(`A faixa ${st.belt} já está com o máximo de graus. Troque a faixa.`);
  if (!confirm(`Dar o ${next}º grau na faixa ${st.belt} para ${st.name}? A contagem de aulas recomeça.`)) return;
  st.degrees = next;
  st.classes = 0;
  st.graduatedAt = Date.now();
  st.history.push(`${next}º grau na faixa ${st.belt}`);
  saveState();
}
function removeDegree(id) {
  const st = state.students.find(s => s.id === id);
  if (!st || !degreesOf(st) || !confirm(`Retirar um grau de ${st.name}?`)) return;
  st.degrees = degreesOf(st) - 1;
  st.history.push(`Grau retirado (faixa ${st.belt})`);
  saveState();
}
function changeBelt(el) {
  const st = state.students.find(s => s.id === el.dataset.arg);
  if (!st) return;
  const belt = el.value;
  if (!confirm(`Trocar a faixa de ${st.name} de ${st.belt} para ${belt}? Os graus e a contagem de aulas voltam a zero.`)) return renderGraduation();
  st.history.push(`${st.belt} → ${belt}`);
  st.belt = belt;
  st.degrees = 0;
  st.classes = 0;
  st.graduatedAt = Date.now();
  saveState();
}

function completedDegreesText(st) {
  const count = degreesOf(st);
  if (!count) return 'Nenhum grau completo';
  const degrees = Array.from({ length: count }, (_, i) => `${i + 1}º`);
  return `${degrees.join(', ')} ${count === 1 ? 'grau completo' : 'graus completos'}`;
}

function nextBeltFor(st) {
  const belts = beltsFor(st.birthDate);
  const index = belts.indexOf(st.belt);
  return index >= 0 ? belts[index + 1] || '' : '';
}

function renderStudents() {
  $('studentsBody').innerHTML = state.students.map(s => {
    const badgeCls = s.status === 'Ativa' ? 'b-ok' : s.status === 'Pausada' ? 'b-warn' : 'b-danger';
    return `<tr>
      <td>${String(s.photo || '').startsWith('data:image/') ? `<img class="thumb" src="${esc(s.photo)}" alt="" />` : ''}<strong>${esc(s.name)}</strong><br><span class="muted">${esc(s.login || '')}${s.phone ? ' • ' + esc(s.phone) : ''}${s.cpf ? ' • CPF ' + maskCpf(s.cpf) : ''}${s.guardian ? ' • Resp.: ' + esc(s.guardian) : ''}</span></td>
      <td>${esc(s.modality || 'Jiu-Jitsu')}</td>
      <td>${esc(s.belt)}<br><span class="muted">${categoryOf(s)}</span></td>
      <td><span class="badge ${badgeCls}">${esc(s.status)}</span></td>
      <td>${s.classes}/70</td>
      <td>${planLabel(s.plan)} — ${money(s.fee)}<br><span class="muted">dia ${s.dueDay}${s.paidUntilYm ? ' • pago até ' + fmtYm(s.paidUntilYm) : ''}</span></td>
      <td class="actions">
        <button data-click="editStudent" data-arg="${s.id}">Editar</button>
        <button data-click="resetAccess" data-arg="${s.id}">${s.authUid ? 'Redefinir senha' : 'Definir senha'}</button>
        <button data-click="enrollFace" data-arg="${s.id}">${s.face ? 'Refazer rosto' : 'Cadastrar rosto'}</button>
        ${s.face ? `<button data-click="removeFace" data-arg="${s.id}">Remover rosto</button>` : ''}
        <button class="btn-danger" data-click="deleteStudent" data-arg="${s.id}">Excluir</button>
      </td>
    </tr>`;
  }).join('');
}

function renderGraduation() {
  const query = ($('gradSearch')?.value || '').trim().toLocaleLowerCase('pt-BR');
  const students = state.students.filter(s => {
    if (!query) return true;
    return [s.name, s.login, s.cpf].some(value =>
      String(value || '').toLocaleLowerCase('pt-BR').includes(query));
  });

  $('gradBody').innerHTML = students.map(s => {
    const pct = Math.min(100, Math.round((s.classes / 70) * 100));
    const nextBelt = nextBeltFor(s);
    const readyForNext = degreesOf(s) === maxDegrees(s.belt) && nextBelt;
    // faixa que não pertence à categoria atual (ex.: fez 16 anos) continua listada até o professor trocar
    const fora = !beltsFor(s.birthDate).includes(s.belt);
    return `<tr>
      <td>${esc(s.name)}<br><span class="muted">${categoryOf(s)}${s.birthDate ? ' • ' + ageOf(s.birthDate) + ' anos' : ' • sem data de nascimento'}</span></td>
      <td><select class="inline-select" data-change="changeBelt" data-arg="${s.id}">${fora ? `<option selected>${esc(s.belt)}</option>` : ''}${beltOptions(s.birthDate, s.belt)}</select>${fora ? '<br><small class="muted">Escolha a faixa da nova categoria</small>' : ''}</td>
      <td>${degreesOf(s)}/${maxDegrees(s.belt)} graus</td>
      <td>
        <div class="progress"><span style="width:${pct}%"></span></div>
        <small class="muted">${s.classes}/70 (${pct}%)</small>
      </td>
      <td><strong>${esc(completedDegreesText(s))}</strong>${readyForNext ? `<br><span class="muted">Próximo de graduar para ${esc(nextBelt)}</span>` : ''}</td>
      <td class="actions"><button class="btn-primary" data-click="addDegree" data-arg="${s.id}">+1 grau</button>
        <button data-click="removeDegree" data-arg="${s.id}" ${degreesOf(s) ? '' : 'disabled'}>−1 grau</button></td>
    </tr>`;
  }).join('') || '<tr><td colspan="6" class="graduation-empty">Nenhum aluno encontrado.</td></tr>';
}
