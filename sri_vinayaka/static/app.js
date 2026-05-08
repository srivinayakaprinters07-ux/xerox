// ============================================================
//  SRI VINAYAKA PRINTERS — Frontend Logic
// ============================================================

const API = '';   // Empty = same origin (Flask serves both)
let allCustomers = [];
let modalMode = '';   // 'pay' | 'charge'
let modalCustomerId = null;

// ── SPLASH ──────────────────────────────────────────────────
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('splash').classList.add('hide');
    setTimeout(() => {
      document.getElementById('splash').style.display = 'none';
      document.getElementById('app').style.display = 'block';
      loadCustomers();
    }, 650);
  }, 2200);
});

// ── LOAD CUSTOMERS ──────────────────────────────────────────
async function loadCustomers() {
  try {
    const res = await fetch(`${API}/api/customers`);
    allCustomers = await res.json();
    renderTable(allCustomers);
    updateHeaderStats(allCustomers);
  } catch (e) {
    showToast('Failed to load customers', 'error');
  }
}

function renderTable(customers) {
  const tbody = document.getElementById('custBody');
  if (!customers.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-row">No customers yet. Add one above ↑</td></tr>`;
    return;
  }
  tbody.innerHTML = customers.map((c, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>
        <div class="cust-name">${esc(c.name)}</div>
        <div class="cust-phone">${c.created_at || ''}</div>
      </td>
      <td>${esc(c.phone || '—')}</td>
      <td class="amount-cell">₹${fmt(c.total_amount)}</td>
      <td class="amount-cell" style="color:var(--green)">₹${fmt(c.paid_amount)}</td>
      <td class="amount-cell">
        <span class="${c.balance > 0 ? 'balance-positive' : 'balance-zero'}">
          ₹${fmt(c.balance)}
        </span>
        <span class="badge ${c.balance > 0 ? 'badge-pending' : 'badge-clear'}" style="margin-left:6px">
          ${c.balance > 0 ? 'Pending' : 'Cleared'}
        </span>
      </td>
      <td>
        <div class="action-group">
          <button class="btn btn-sm btn-pay"    onclick="openPayModal(${c.id},'${esc(c.name)}')">Pay</button>
          <button class="btn btn-sm btn-charge" onclick="openChargeModal(${c.id},'${esc(c.name)}')">+ Charge</button>
          <button class="btn btn-sm btn-check"  onclick="showHistory(${c.id},'${esc(c.name)}')">Check</button>
          <button class="btn btn-sm btn-del"    onclick="deleteCustomer(${c.id},'${esc(c.name)}')">✕</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function updateHeaderStats(customers) {
  document.getElementById('statTotal').textContent = customers.length;
  const pending = customers.reduce((s, c) => s + c.balance, 0);
  document.getElementById('statPending').textContent = `₹${fmt(pending)}`;
}

// ── FILTER ──────────────────────────────────────────────────
function filterCustomers() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const filtered = allCustomers.filter(c =>
    c.name.toLowerCase().includes(q) ||
    (c.phone && c.phone.includes(q))
  );
  renderTable(filtered);
}

// ── ADD CUSTOMER ────────────────────────────────────────────
async function addCustomer() {
  const name   = document.getElementById('custName').value.trim();
  const phone  = document.getElementById('custPhone').value.trim();
  const amount = parseFloat(document.getElementById('custAmount').value);

  if (!name)        return showToast('Please enter customer name', 'error');
  if (!amount || amount <= 0) return showToast('Please enter a valid amount', 'error');

  try {
    const res = await fetch(`${API}/api/customers`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ name, phone, total_amount: amount })
    });
    const data = await res.json();
    if (data.error) return showToast(data.error, 'error');
    showToast(`${name} added successfully!`, 'success');
    document.getElementById('custName').value   = '';
    document.getElementById('custPhone').value  = '';
    document.getElementById('custAmount').value = '';
    loadCustomers();
  } catch (e) {
    showToast('Failed to add customer', 'error');
  }
}

// ── PAY / CHARGE MODALS ─────────────────────────────────────
function openPayModal(id, name) {
  modalMode = 'pay';
  modalCustomerId = id;
  document.getElementById('modalLabel').textContent  = 'Payment';
  document.getElementById('modalTitle').textContent  = `Collect from ${name}`;
  document.getElementById('modalBtn').textContent    = 'Confirm Payment';
  document.getElementById('modalAmount').value = '';
  document.getElementById('modalNote').value   = '';
  document.getElementById('actionModal').classList.add('open');
  setTimeout(() => document.getElementById('modalAmount').focus(), 100);
}

function openChargeModal(id, name) {
  modalMode = 'charge';
  modalCustomerId = id;
  document.getElementById('modalLabel').textContent  = 'Add Charge';
  document.getElementById('modalTitle').textContent  = `Charge to ${name}`;
  document.getElementById('modalBtn').textContent    = 'Add Charge';
  document.getElementById('modalAmount').value = '';
  document.getElementById('modalNote').value   = '';
  document.getElementById('actionModal').classList.add('open');
  setTimeout(() => document.getElementById('modalAmount').focus(), 100);
}

function closeModal() {
  document.getElementById('actionModal').classList.remove('open');
}

async function submitModal() {
  const amount = parseFloat(document.getElementById('modalAmount').value);
  const note   = document.getElementById('modalNote').value.trim();

  if (!amount || amount <= 0) return showToast('Enter a valid amount', 'error');

  const endpoint = modalMode === 'pay'
    ? `/api/customers/${modalCustomerId}/pay`
    : `/api/customers/${modalCustomerId}/charge`;

  try {
    const res = await fetch(`${API}${endpoint}`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ amount, note })
    });
    const data = await res.json();
    if (data.error) return showToast(data.error, 'error');
    showToast(modalMode === 'pay' ? 'Payment recorded!' : 'Charge added!', 'success');
    closeModal();
    loadCustomers();
  } catch (e) {
    showToast('Something went wrong', 'error');
  }
}

// ── HISTORY ─────────────────────────────────────────────────
async function showHistory(id, name) {
  document.getElementById('histTitle').textContent = `${name} — Transactions`;
  document.getElementById('custSummary').innerHTML = '<p style="color:var(--gray)">Loading…</p>';
  document.getElementById('txnList').innerHTML     = '';
  document.getElementById('historyModal').classList.add('open');

  try {
    const res  = await fetch(`${API}/api/customers/${id}/transactions`);
    const data = await res.json();
    if (data.error) return;

    const c = data.customer;
    document.getElementById('custSummary').innerHTML = `
      <div class="sum-box">
        <div class="sum-val">₹${fmt(c.total_amount)}</div>
        <div class="sum-lbl">Total Billed</div>
      </div>
      <div class="sum-box">
        <div class="sum-val green">₹${fmt(c.paid_amount)}</div>
        <div class="sum-lbl">Total Paid</div>
      </div>
      <div class="sum-box">
        <div class="sum-val ${c.balance > 0 ? 'red' : 'green'}">₹${fmt(c.balance)}</div>
        <div class="sum-lbl">Balance Due</div>
      </div>
    `;

    if (!data.transactions.length) {
      document.getElementById('txnList').innerHTML = '<p style="color:var(--gray);text-align:center;padding:20px">No transactions yet.</p>';
      return;
    }

    document.getElementById('txnList').innerHTML = data.transactions.map(t => `
      <div class="txn-item">
        <div class="txn-icon ${t.transaction_type}">
          ${t.transaction_type === 'payment' ? '✓' : '📋'}
        </div>
        <div class="txn-body">
          <div class="txn-note">${esc(t.note || (t.transaction_type === 'payment' ? 'Payment received' : 'Charge added'))}</div>
          <div class="txn-date">${t.created_at}</div>
        </div>
        <div class="txn-amount ${t.transaction_type}">
          ${t.transaction_type === 'payment' ? '−' : '+'}₹${fmt(t.amount)}
        </div>
      </div>
    `).join('');

  } catch (e) {
    showToast('Failed to load transactions', 'error');
  }
}

function closeHistory() {
  document.getElementById('historyModal').classList.remove('open');
}

// ── DELETE ───────────────────────────────────────────────────
async function deleteCustomer(id, name) {
  if (!confirm(`Delete "${name}" and all their transactions? This cannot be undone.`)) return;
  try {
    const res  = await fetch(`${API}/api/customers/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.error) return showToast(data.error, 'error');
    showToast(`${name} deleted.`, 'success');
    loadCustomers();
  } catch (e) {
    showToast('Failed to delete', 'error');
  }
}

// ── HELPERS ──────────────────────────────────────────────────
function fmt(n) { return Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

let toastTimer;
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

// Enter key to submit add form
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && document.activeElement.closest('.add-card')) addCustomer();
  if (e.key === 'Enter' && document.getElementById('actionModal').classList.contains('open')) submitModal();
  if (e.key === 'Escape') { closeModal(); closeHistory(); }
});
