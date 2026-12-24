/* ===== Estoque de bebidas ===== */

/* ---------- estoque ---------- */
const stockStatus = p => (p.qty <= 0 ? ['Zerado', 'b-danger'] : p.qty <= p.minQty ? ['Baixo', 'b-warn'] : ['OK', 'b-ok']);
const lowStockList = () => state.products.filter(p => p.qty <= p.minQty);

function resetProductForm() {
  ['pdEditId', 'pdName'].forEach(id => ($(id).value = ''));
  $('pdQty').value = 0; $('pdQty').disabled = false;
  $('pdMin').value = 5; $('pdCost').value = 0; $('pdPrice').value = 0;
}
function saveProduct() {
  const id = $('pdEditId').value;
  const name = $('pdName').value.trim();
  if (!name) return alert('Informe o nome da bebida.');
  const data = {
    name,
    minQty: Math.max(0, Math.floor(Number($('pdMin').value) || 0)),
    cost: Math.max(0, Number($('pdCost').value) || 0),
    price: Math.max(0, Number($('pdPrice').value) || 0)
  };
  if (id) {
    const p = state.products.find(x => x.id === id);
    if (p) Object.assign(p, data);
  } else {
    const qty = Math.max(0, Math.floor(Number($('pdQty').value) || 0));
    const pid = 'b_' + Date.now();
    state.products.push({ id: pid, ...data, qty });
    if (qty > 0) state.stockMoves.unshift({ id: 'm_' + Date.now(), date: todayISO(), productId: pid, name, type: 'entrada', qty, note: 'Estoque inicial' });
  }
  resetProductForm();
  saveState();
}
function editProduct(id) {
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  $('pdEditId').value = p.id;
  $('pdName').value = p.name;
  $('pdQty').value = p.qty; $('pdQty').disabled = true; // estoque só muda por entrada/baixa/venda
  $('pdMin').value = p.minQty; $('pdCost').value = p.cost; $('pdPrice').value = p.price;
  switchTab('stock');
}
function deleteProduct(id) {
  if (!confirm('Excluir esta bebida do cadastro? O histórico de vendas é mantido.')) return;
  state.products = state.products.filter(p => p.id !== id);
  saveState();
}
function sellProduct() {
  const p = state.products.find(x => x.id === $('slProduct').value);
  const qty = Math.floor(Number($('slQty').value) || 0);
  if (!p) return alert('Cadastre uma bebida primeiro.');
  if (qty < 1) return alert('Informe a quantidade.');
  if (qty > p.qty) return alert(`Estoque insuficiente: restam ${p.qty} unidade(s) de ${p.name}.`);
  const method = $('slMethod').value;
  p.qty -= qty;
  const date = todayISO();
  state.sales.unshift({ id: 'v_' + Date.now(), date, productId: p.id, name: p.name, qty, unitPrice: p.price, unitCost: p.cost, total: qty * p.price, method });
  state.stockMoves.unshift({ id: 'm_' + Date.now(), date, productId: p.id, name: p.name, type: 'venda', qty, note: `${money(qty * p.price)} — ${method}` });
  $('slQty').value = 1;
  saveState();
}
function moveStock() {
  const p = state.products.find(x => x.id === $('msProduct').value);
  const qty = Math.floor(Number($('msQty').value) || 0);
  const type = $('msType').value;
  if (!p) return alert('Cadastre uma bebida primeiro.');
  if (qty < 1) return alert('Informe a quantidade.');
  if (type === 'baixa' && qty > p.qty) return alert(`Estoque insuficiente: restam ${p.qty} unidade(s).`);
  let note = '';
  if (type === 'entrada') {
    p.qty += qty;
    const cost = Number($('msCost').value);
    if (cost > 0) { p.cost = cost; note = `Custo unit. ${money(cost)}`; }
  } else {
    p.qty -= qty;
    note = 'Perda / consumo próprio';
  }
  state.stockMoves.unshift({ id: 'm_' + Date.now(), date: todayISO(), productId: p.id, name: p.name, type, qty, note });
  $('msQty').value = 1; $('msCost').value = '';
  saveState();
}

function renderStock() {
  $('stockBody').innerHTML = state.products.map(p => {
    const [label, cls] = stockStatus(p);
    return `<tr>
      <td><strong>${esc(p.name)}</strong></td><td>${p.qty}</td><td>${p.minQty}</td>
      <td>${money(p.cost)}</td><td>${money(p.price)}</td>
      <td><span class="badge ${cls}">${label}</span></td>
      <td class="actions">
        <button data-click="editProduct" data-arg="${p.id}">Editar</button>
        <button class="btn-danger" data-click="deleteProduct" data-arg="${p.id}">Excluir</button>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="7" class="muted">Nenhuma bebida cadastrada.</td></tr>';

  const opts = state.products.map(p => `<option value="${esc(p.id)}">${esc(p.name)} — ${p.qty} un. — ${money(p.price)}</option>`).join('');
  fillSelect('slProduct', opts);
  fillSelect('msProduct', opts);
  fillSelect('slMethod', METHODS.map(m => `<option>${m}</option>`).join(''));

  const typeBadge = { entrada: 'b-ok', venda: 'b-info', baixa: 'b-danger' };
  const typeLabel = { entrada: 'Entrada', venda: 'Venda', baixa: 'Baixa' };
  $('moveBody').innerHTML = state.stockMoves.slice(0, 30).map(m => `<tr>
    <td>${fmtDate(m.date)}</td><td>${esc(m.name)}</td>
    <td><span class="badge ${typeBadge[m.type] || 'b-info'}">${typeLabel[m.type] || esc(m.type)}</span></td>
    <td>${m.qty}</td><td class="muted">${esc(m.note || '')}</td>
  </tr>`).join('') || '<tr><td colspan="5" class="muted">Sem movimentações ainda.</td></tr>';
}
