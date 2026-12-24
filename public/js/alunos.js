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
  ['stEditId', 'stName', 'stPhone', 'stBirth', 'stCpf'].forEach(id => ($(id).value = ''));
  $('stDegrees').value = 0;
  $('stBelt').value = 'Branca';
  $('stKidsBelt').value = 'Branca';
  $('stStatus').value = 'Ativa';
  fillPlanSelects();
  $('stPlan').value = 'basico';
  $('stFee').value = state.settings.plans.basico;
  $('stDueDay').value = 10;
}
function saveStudent() {
  const id = $('stEditId').value;
  const name = $('stName').value.trim();
  if (!name) return alert('Informe o nome do aluno.');
  const cpf = onlyDigits($('stCpf').value);
  if (cpf && !cpfValid(cpf)) return alert('CPF inválido.');
  if (cpf && state.students.some(s => s.cpf === cpf && s.id !== id)) return alert('Já existe um aluno com este CPF.');
  const payload = {
    name,
    cpf,
    phone: $('stPhone').value.trim(),
    birthDate: $('stBirth').value,
    belt: $('stBelt').value,
    kidsBelt: $('stKidsBelt').value,
    degrees: Math.min(maxDegrees($('stBelt').value), Math.max(0, Math.floor(Number($('stDegrees').value) || 0))),
    status: $('stStatus').value,
    plan: $('stPlan').value,
    fee: Number($('stFee').value) || 0,
    dueDay: Math.min(28, Math.max(1, Number($('stDueDay').value) || 10))
  };
  if (id) {
    const st = state.students.find(s => s.id === id);
    if (st) {
      if (st.belt !== payload.belt) st.history.push(`${st.belt} → ${payload.belt}`);
      Object.assign(st, payload);
    }
  } else {
    state.students.push({ id: 's_' + Date.now(), ...payload, classes: 0, paidUntilYm: '', history: [`${payload.belt} (cadastro)`] });
  }
  resetStudentForm();
  saveState();
}
function editStudent(id) {
  const st = state.students.find(s => s.id === id);
  if (!st) return;
  $('stEditId').value = st.id;
  $('stName').value = st.name;
  $('stPhone').value = st.phone || '';
  $('stBirth').value = st.birthDate || '';
  $('stCpf').value = formatCpf(st.cpf);
  $('stBelt').value = st.belt;
  $('stKidsBelt').value = st.kidsBelt || 'Branca';
  $('stDegrees').value = st.degrees || 0;
  $('stStatus').value = st.status;
  $('stPlan').value = st.plan;
  $('stFee').value = st.fee;
  $('stDueDay').value = st.dueDay;
  switchTab('students');
}
function deleteStudent(id) {
  if (!confirm('Excluir este aluno?')) return;
  state.students = state.students.filter(s => s.id !== id);
  saveState();
}
function resetAccess(id) {
  const st = state.students.find(s => s.id === id);
  if (!st) return;
  if (!st.cpf) return alert('Cadastre o CPF do aluno antes de liberar o acesso.');
  if (!confirm(`Redefinir a senha de ${st.name}? A conta Google também é desvinculada. No próximo acesso ele cria uma nova senha usando o CPF.`)) return;
  st.passHash = ''; st.passSalt = '';
  st.googleUid = ''; st.email = '';
  saveState();
}
function addDegree(id) {
  const st = state.students.find(s => s.id === id);
  if (!st) return;
  const atual = st.degrees || 0;
  if (atual >= maxDegrees(st.belt)) return alert(`A faixa ${st.belt} já tem ${atual} graus. Use "Nova faixa".`);
  if (!confirmGraduation(st, `Adicionar o ${atual + 1}º grau na faixa ${st.belt} de ${st.name}?`)) return;
  st.history.push(`Faixa ${st.belt}: ${atual + 1}º grau`);
  st.degrees = atual + 1;
  restartCycle(st);
  saveState();
}
function confirmGraduation(st, pergunta) {
  const faltam = remainingClasses(st);
  return confirm(pergunta + (faltam ? ` Ainda faltam ${faltam} aulas.` : '') + ' O contador volta para 70.');
}
function restartCycle(st) {
  st.classes = 0;
  st.graduatedAt = Date.now();
}
function promoteStudent(id) {
  const st = state.students.find(s => s.id === id);
  if (!st) return;
  const next = BELTS[BELTS.indexOf(st.belt) + 1];
  if (!next) return alert('A faixa Preta é a última. Use "+1 grau".');
  if (!confirmGraduation(st, `Trocar a faixa de ${st.name} de ${st.belt} para ${next}?`)) return;
  st.history.push(`${st.belt} → ${next}`);
  st.belt = next;
  st.degrees = 0;
  restartCycle(st);
  saveState();
}

function renderStudents() {
  $('studentsBody').innerHTML = state.students.map(s => {
    const badgeCls = s.status === 'Ativa' ? 'b-ok' : s.status === 'Pausada' ? 'b-warn' : 'b-danger';
    return `<tr>
      <td>${String(s.photo || '').startsWith('data:image/') ? `<img class="thumb" src="${esc(s.photo)}" alt="" />` : ''}<strong>${esc(s.name)}</strong><br><span class="muted">${esc(s.phone || '')}${s.cpf ? ' • CPF ' + maskCpf(s.cpf) : ''}</span></td>
      <td>${esc(beltLabel(s))}</td>
      <td>${esc(s.kidsBelt || 'Branca')}</td>
      <td><span class="badge ${badgeCls}">${esc(s.status)}</span></td>
      <td>${s.classes}/70</td>
      <td>${planLabel(s.plan)} — ${money(s.fee)}<br><span class="muted">dia ${s.dueDay}${s.paidUntilYm ? ' • pago até ' + fmtYm(s.paidUntilYm) : ''}</span></td>
      <td class="actions">
        <button data-click="editStudent" data-arg="${s.id}">Editar</button>
        ${s.cpf ? `<button data-click="resetAccess" data-arg="${s.id}">Redefinir senha</button>` : ''}
        <button data-click="enrollFace" data-arg="${s.id}">${s.face ? 'Refazer rosto' : 'Cadastrar rosto'}</button>
        ${s.face ? `<button data-click="removeFace" data-arg="${s.id}">Remover rosto</button>` : ''}
        <button class="btn-danger" data-click="deleteStudent" data-arg="${s.id}">Excluir</button>
      </td>
    </tr>`;
  }).join('');
}

function renderGraduation() {
  $('gradBody').innerHTML = state.students.map(s => {
    const pct = Math.min(100, Math.round((s.classes / 70) * 100));
    return `<tr>
      <td>${esc(s.name)}</td>
      <td>${esc(beltLabel(s))}</td>
      <td>
        <div class="progress"><span style="width:${pct}%"></span></div>
        <small class="muted">${s.classes}/70 • faltam ${remainingClasses(s)}</small>
      </td>
      <td><small class="muted">${(s.history || []).map(esc).join(' • ')}</small></td>
      <td class="actions"><button class="btn-primary" data-click="addDegree" data-arg="${s.id}">+1 grau</button>
        <button data-click="promoteStudent" data-arg="${s.id}">Nova faixa</button></td>
    </tr>`;
  }).join('');
}
