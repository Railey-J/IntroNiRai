(function () {
  // ===== CHANGE THIS PASSWORD =====
  const PASSWORD = 'wsf2026';
  // ================================
  const KEY = 'wsf_orders';
  const STATUSES = ['Pending', 'Paid', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
  const REVENUE_STATUSES = ['Paid', 'Packed', 'Shipped', 'Delivered'];
  const $ = id => document.getElementById(id);

  const peso = n => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = iso => new Date(iso).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(orders) { localStorage.setItem(KEY, JSON.stringify(orders)); }

  // ----- Login -----
  function showApp() {
    $('login').hidden = true;
    $('app').hidden = false;
    render();
  }
  function tryLogin() {
    if ($('pw').value === PASSWORD) {
      sessionStorage.setItem('wsf_admin', '1');
      showApp();
    } else {
      $('loginErr').textContent = 'Wrong password.';
    }
  }
  $('loginBtn').addEventListener('click', tryLogin);
  $('pw').addEventListener('keydown', e => { if (e.key === 'Enter') tryLogin(); });
  $('logoutBtn').addEventListener('click', () => { sessionStorage.removeItem('wsf_admin'); location.reload(); });

  // ----- Filters -----
  $('statusFilter').innerHTML = '<option value="">All statuses</option>' + STATUSES.map(s => `<option>${s}</option>`).join('');
  $('search').addEventListener('input', render);
  $('statusFilter').addEventListener('change', render);

  // ----- Render -----
  function render() {
    const orders = load().sort((a, b) => new Date(b.date) - new Date(a.date));
    const q = $('search').value.trim().toLowerCase();
    const sf = $('statusFilter').value;

    // stats
    const counted = orders.filter(o => REVENUE_STATUSES.includes(o.status));
    $('sOrders').textContent = orders.length;
    $('sRevenue').textContent = peso(counted.reduce((s, o) => s + o.total, 0));
    $('sPending').textContent = orders.filter(o => ['Pending', 'Paid', 'Packed'].includes(o.status)).length;
    $('sItems').textContent = counted.reduce((s, o) => s + o.items.reduce((n, i) => n + i.quantity, 0), 0);

    // orders table
    const shown = orders.filter(o => {
      if (sf && o.status !== sf) return false;
      if (!q) return true;
      return [o.id, o.customer.name, o.customer.phone].join(' ').toLowerCase().includes(q);
    });
    $('noOrders').style.display = shown.length ? 'none' : 'block';
    $('orderRows').innerHTML = shown.map(o => `
      <tr>
        <td class="mono"><button class="link" data-view="${esc(o.id)}">${esc(o.id)}</button></td>
        <td>${fmtDate(o.date)}</td>
        <td>${esc(o.customer.name)}<small>${esc(o.customer.phone)}</small></td>
        <td>${o.items.reduce((n, i) => n + i.quantity, 0)}</td>
        <td>${peso(o.total)}</td>
        <td>${esc(o.payment)}</td>
        <td>
          <select data-status="${esc(o.id)}">
            ${STATUSES.map(s => `<option${s === o.status ? ' selected' : ''}>${s}</option>`).join('')}
          </select>
        </td>
        <td><button class="del" data-del="${esc(o.id)}" title="Delete">✕</button></td>
      </tr>`).join('');

    // sold products
    const sold = {};
    counted.forEach(o => o.items.forEach(i => {
      sold[i.title] = sold[i.title] || { units: 0, revenue: 0 };
      sold[i.title].units += i.quantity;
      sold[i.title].revenue += i.price * i.quantity;
    }));
    const rows = Object.entries(sold).sort((a, b) => b[1].units - a[1].units);
    $('soldRows').innerHTML = rows.length
      ? rows.map(([name, d]) => `<tr><td>${esc(name)}</td><td>${d.units}</td><td>${peso(d.revenue)}</td></tr>`).join('')
      : '<tr><td colspan="3" class="empty">Nothing sold yet.</td></tr>';
  }

  // ----- Actions -----
  document.addEventListener('change', e => {
    const id = e.target.dataset && e.target.dataset.status;
    if (!id) return;
    const orders = load();
    const o = orders.find(x => x.id === id);
    if (o) { o.status = e.target.value; save(orders); render(); }
  });

  document.addEventListener('click', e => {
    const view = e.target.closest('[data-view]');
    const del = e.target.closest('[data-del]');
    if (view) openModal(view.dataset.view);
    if (del && confirm('Delete order ' + del.dataset.del + '? This cannot be undone.')) {
      save(load().filter(o => o.id !== del.dataset.del));
      render();
    }
    if (e.target.id === 'modal' || e.target.id === 'closeModal') $('modal').classList.remove('show');
  });

  function openModal(id) {
    const o = load().find(x => x.id === id);
    if (!o) return;
    $('modalBody').innerHTML = `
      <h3>${esc(o.id)}</h3>
      <p><span class="badge ${esc(o.status)}">${esc(o.status)}</span> &nbsp; ${fmtDate(o.date)}</p>
      <hr>
      <p><b>Name:</b> ${esc(o.customer.name)}</p>
      <p><b>Phone:</b> ${esc(o.customer.phone)}</p>
      <p><b>Address:</b> ${esc(o.customer.address)}</p>
      <p><b>Payment:</b> ${esc(o.payment)}</p>
      <hr>
      ${o.items.map(i => `<div class="line"><span>${esc(i.title)} × ${i.quantity}</span><span>${peso(i.price * i.quantity)}</span></div>`).join('')}
      <div class="line total"><span>Total</span><span>${peso(o.total)}</span></div>
      <button class="btn" id="closeModal">Close</button>`;
    $('modal').classList.add('show');
  }

  // ----- Test order -----
  $('testBtn').addEventListener('click', () => {
    const orders = load();
    orders.push({
      id: 'WSF-' + Date.now().toString(36).toUpperCase(),
      date: new Date().toISOString(),
      customer: { name: 'Test Customer', phone: '09171234567', address: '123 Sample St, Malolos, Bulacan' },
      items: [{ id: 1, title: 'WSF Heavyweight Tee', price: 45, quantity: 2 }, { id: 4, title: 'So Fly Beanie', price: 30, quantity: 1 }],
      total: 120, payment: 'GCash', status: 'Paid'
    });
    save(orders);
    render();
  });

  // ----- Export CSV -----
  $('exportBtn').addEventListener('click', () => {
    const cell = v => '"' + String(v).replace(/"/g, '""') + '"';
    const lines = [['Order', 'Date', 'Name', 'Phone', 'Address', 'Items', 'Total', 'Payment', 'Status'].map(cell).join(',')];
    load().forEach(o => lines.push([
      o.id, o.date, o.customer.name, o.customer.phone, o.customer.address,
      o.items.map(i => i.title + ' x' + i.quantity).join('; '), o.total, o.payment, o.status
    ].map(cell).join(',')));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv' }));
    a.download = 'wsf-orders.csv';
    a.click();
  });

  // Live update when a new order is placed in another tab
  window.addEventListener('storage', e => { if (e.key === KEY && !$('app').hidden) render(); });

  if (sessionStorage.getItem('wsf_admin')) showApp();
})();
