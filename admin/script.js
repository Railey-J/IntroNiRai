(function() {
  // Product Data
  const PRODUCTS = [
    { id: 1, title: 'WSF Heavyweight Tee', price: 45.00, emoji: '👕' },
    { id: 2, title: 'Everyday Flyin Hoodie', price: 95.00, emoji: '🧥' },
    { id: 3, title: 'Cargo Pants (Black)', price: 110.00, emoji: '👖' },
    { id: 4, title: 'So Fly Beanie', price: 30.00, emoji: '🧢' },
    { id: 5, title: 'Varsity Jacket', price: 160.00, emoji: '🧥' },
    { id: 6, title: 'Oversized Tote Bag', price: 40.00, emoji: '👜' }
  ];

  let cart = [];
  let isProcessing = false;

  // DOM Elements
  const productGrid = document.getElementById('productGrid');
  const cartDrawer = document.getElementById('cartDrawer');
  const cartOverlay = document.getElementById('cartOverlay');
  const openCartBtn = document.getElementById('openCartBtn');
  const closeCartBtn = document.getElementById('closeCartBtn');
  const cartItemsList = document.getElementById('cartItemsList');
  const cartTotalAmount = document.getElementById('cartTotalAmount');
  const headerBagCount = document.getElementById('headerBagCount');
  const checkoutBtn = document.getElementById('checkoutBtn');
  const scrollToShopBtn = document.getElementById('scrollToShopBtn');
  
  const checkoutModal = document.getElementById('checkoutModal');
  const cancelModalBtn = document.getElementById('cancelModalBtn');
  const confirmPaymentBtn = document.getElementById('confirmPaymentBtn');
  const toast = document.getElementById('toast');

  // Utilities
  function formatPrice(value) {
    return '₱' + value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  let toastTimeout;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('show'), 2500);
  }

  // Render Products
  function renderProducts() {
    productGrid.innerHTML = PRODUCTS.map(product => `
      <div class="product-card">
        <div class="product-img">${product.emoji}</div>
        <div class="product-info">
          <div class="product-title">${product.title}</div>
          <div class="product-price">${formatPrice(product.price)}</div>
          <button class="btn-add" data-add-id="${product.id}">Add to Bag</button>
        </div>
      </div>
    `).join('');
  }

  // Cart Logic
  function addToCart(id) {
    const product = PRODUCTS.find(p => p.id === id);
    const existing = cart.find(item => item.id === id);
    
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ ...product, quantity: 1 });
    }
    
    updateCartUI();
    showToast(`${product.title} added`);
  }

  function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    updateCartUI();
  }

  function updateQuantity(id, delta) {
    const item = cart.find(item => item.id === id);
    if (!item) return;
    
    item.quantity += delta;
    if (item.quantity <= 0) {
      removeFromCart(id);
    } else {
      updateCartUI();
    }
  }

  function getCartTotal() {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }

  function getTotalItems() {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }

  // Update UI
  function updateCartUI() {
    const totalItems = getTotalItems();
    headerBagCount.textContent = totalItems;
    
    if (cart.length === 0) {
      cartItemsList.innerHTML = `<div class="empty-cart-msg">Your bag is empty.</div>`;
    } else {
      cartItemsList.innerHTML = cart.map(item => `
        <div class="cart-item">
          <div class="cart-item-info">
            <span class="cart-item-name">${item.title}</span>
            <span class="cart-item-price">${formatPrice(item.price)}</span>
          </div>
          <div class="cart-item-actions">
            <button class="qty-btn" data-dec="${item.id}">−</button>
            <span class="item-qty">${item.quantity}</span>
            <button class="qty-btn" data-inc="${item.id}">+</button>
            <button class="remove-btn" data-rem="${item.id}"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      `).join('');
    }

    const total = getCartTotal();
    cartTotalAmount.textContent = formatPrice(total);
    checkoutBtn.disabled = cart.length === 0;
  }

  // Event Listeners - Cart Interactions
  document.addEventListener('click', (e) => {
    // Add to cart
    if (e.target.matches('[data-add-id]')) {
      addToCart(Number(e.target.dataset.addId));
      // Open cart automatically
      cartDrawer.classList.add('open');
      cartOverlay.classList.add('open');
    }
    // Increment
    if (e.target.matches('[data-inc]')) {
      updateQuantity(Number(e.target.dataset.inc), 1);
    }
    // Decrement
    if (e.target.matches('[data-dec]')) {
      updateQuantity(Number(e.target.dataset.dec), -1);
    }
    // Remove
    if (e.target.closest('[data-rem]')) {
      removeFromCart(Number(e.target.closest('[data-rem]').dataset.rem));
    }
  });

  // Scroll to shop button
  scrollToShopBtn.addEventListener('click', () => {
    document.getElementById('shop').scrollIntoView({behavior: 'smooth'});
  });

  // Open/Close Cart Drawer
  openCartBtn.addEventListener('click', () => {
    cartDrawer.classList.add('open');
    cartOverlay.classList.add('open');
  });

  function closeCart() {
    cartDrawer.classList.remove('open');
    cartOverlay.classList.remove('open');
  }

  closeCartBtn.addEventListener('click', closeCart);
  cartOverlay.addEventListener('click', closeCart);

  // ===== Checkout flow: details -> payment panel -> receipt =====
  const stepDetails = document.getElementById('stepDetails');
  const stepPay = document.getElementById('stepPay');
  const stepReceipt = document.getElementById('stepReceipt');
  const METHOD_NAMES = { gcash: 'GCash', maya: 'Maya', card: 'Card', cod: 'Cash on Delivery' };
  let currentStep = 'details';
  let pendingOrder = null;
  let qrTimer = null;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function showStep(name) {
    currentStep = name;
    stepDetails.hidden = name !== 'details';
    stepPay.hidden = name !== 'pay';
    stepReceipt.hidden = name !== 'receipt';
    if (name !== 'pay') clearInterval(qrTimer);
  }

  checkoutBtn.addEventListener('click', () => {
    if (cart.length === 0) return;
    showStep('details');
    checkoutModal.classList.add('show');
  });
  cancelModalBtn.addEventListener('click', () => checkoutModal.classList.remove('show'));
  checkoutModal.addEventListener('click', (e) => {
    if (e.target === checkoutModal && currentStep !== 'pay') checkoutModal.classList.remove('show');
  });

  // Step 1 -> Step 2
  confirmPaymentBtn.addEventListener('click', () => {
    const name = document.getElementById('custName').value.trim();
    const phone = document.getElementById('custPhone').value.trim();
    const address = document.getElementById('custAddress').value.trim();
    if (!name || !phone || !address) { showToast('Fill in all delivery details'); return; }

    pendingOrder = {
      id: 'WSF-' + Date.now().toString(36).toUpperCase(),
      date: new Date().toISOString(),
      customer: { name, phone, address },
      items: cart.map(i => ({ id: i.id, title: i.title, price: i.price, quantity: i.quantity })),
      total: getCartTotal(),
      method: document.querySelector('input[name="payment"]:checked').value
    };
    const m = pendingOrder.method;
    if (m === 'gcash' || m === 'maya') renderWallet(pendingOrder);
    else if (m === 'card') renderCard(pendingOrder);
    else renderCod(pendingOrder);
    showStep('pay');
  });

  function backToDetails() { showStep('details'); }

  function summaryHTML(o) {
    const n = o.items.reduce((s, i) => s + i.quantity, 0);
    return `<div class="pay-summary">
      <div class="pay-line"><span>Order</span><span>${o.id}</span></div>
      <div class="pay-line"><span>Items</span><span>${n}</span></div>
      <div class="pay-line total"><span>${o.method === 'cod' ? 'Pay on delivery' : 'Amount due'}</span><span>${formatPrice(o.total)}</span></div>
    </div>`;
  }
  function itemsHTML(o) {
    return o.items.map(i => `<div class="pay-line"><span>${esc(i.title)} × ${i.quantity}</span><span>${formatPrice(i.price * i.quantity)}</span></div>`).join('');
  }

  // Simulated processing, then save order + show receipt
  function processPayment(btn, status, paymentLabel) {
    if (isProcessing) return;
    isProcessing = true;
    btn.disabled = true;
    btn.textContent = 'Processing...';
    setTimeout(() => { isProcessing = false; finishOrder(status, paymentLabel); }, 1500);
  }

  // ----- E-wallet (GCash / Maya): QR -----
  function renderWallet(o) {
    const label = METHOD_NAMES[o.method];
    stepPay.innerHTML = `
      <h3>Pay with ${label}</h3>
      ${summaryHTML(o)}
      <div class="qr-box"><div id="qrCode"></div></div>
      <p class="pay-note">Open ${label}, tap <b>Scan QR</b> and pay <b>${formatPrice(o.total)}</b>.<br>QR expires in <b id="qrTimer">10:00</b></p>
      <div class="modal-actions">
        <button class="btn-cancel" id="payBack">Back</button>
        <button class="btn-pay" id="payConfirm">I've Paid</button>
      </div>`;
    const qrEl = document.getElementById('qrCode');
    const payload = `WSF|${o.id}|${label}|${o.total.toFixed(2)}`;
    if (typeof QRCode !== 'undefined') {
      new QRCode(qrEl, { text: payload, width: 190, height: 190, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
    } else {
      qrEl.textContent = 'QR unavailable - check your internet connection.';
    }
    const btn = document.getElementById('payConfirm');
    const timerEl = document.getElementById('qrTimer');
    let left = 600;
    clearInterval(qrTimer);
    qrTimer = setInterval(() => {
      left--;
      if (left <= 0) {
        clearInterval(qrTimer);
        timerEl.textContent = 'Expired';
        btn.disabled = true;
        qrEl.style.opacity = 0.15;
        return;
      }
      timerEl.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    }, 1000);
    document.getElementById('payBack').onclick = backToDetails;
    btn.onclick = () => processPayment(btn, 'Paid', label);
  }

  // ----- Card form -----
  function luhn(n) {
    let sum = 0, alt = false;
    for (let i = n.length - 1; i >= 0; i--) {
      let d = +n[i];
      if (alt) { d *= 2; if (d > 9) d -= 9; }
      sum += d; alt = !alt;
    }
    return n.length >= 13 && sum % 10 === 0;
  }
  function cardBrand(n) {
    if (/^4/.test(n)) return 'Visa';
    if (/^(5[1-5]|2[2-7])/.test(n)) return 'Mastercard';
    if (/^3[47]/.test(n)) return 'Amex';
    return 'Card';
  }

  function renderCard(o) {
    stepPay.innerHTML = `
      <h3>Card Payment</h3>
      ${summaryHTML(o)}
      <div class="card-form">
        <input type="text" id="cardNumber" inputmode="numeric" maxlength="23" placeholder="Card number" autocomplete="off">
        <input type="text" id="cardName" placeholder="Name on card" autocomplete="off">
        <div class="card-row">
          <input type="text" id="cardExp" inputmode="numeric" maxlength="5" placeholder="MM/YY" autocomplete="off">
          <input type="password" id="cardCvv" inputmode="numeric" maxlength="4" placeholder="CVV" autocomplete="off">
        </div>
        <div class="form-err" id="cardErr"></div>
      </div>
      <div class="modal-actions">
        <button class="btn-cancel" id="payBack">Back</button>
        <button class="btn-pay" id="payConfirm">Pay ${formatPrice(o.total)}</button>
      </div>`;
    const num = document.getElementById('cardNumber');
    const exp = document.getElementById('cardExp');
    num.addEventListener('input', () => {
      num.value = num.value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
    });
    exp.addEventListener('input', () => {
      const d = exp.value.replace(/\D/g, '').slice(0, 4);
      exp.value = d.length >= 3 ? d.slice(0, 2) + '/' + d.slice(2) : d;
    });
    document.getElementById('payBack').onclick = backToDetails;
    const btn = document.getElementById('payConfirm');
    btn.onclick = () => {
      const err = document.getElementById('cardErr');
      const digits = num.value.replace(/\D/g, '');
      const holder = document.getElementById('cardName').value.trim();
      const cvv = document.getElementById('cardCvv').value;
      const [mm, yy] = exp.value.split('/');
      const expDate = new Date(2000 + Number(yy), Number(mm), 0, 23, 59, 59);
      let msg = '';
      if (!luhn(digits)) msg = 'Enter a valid card number.';
      else if (holder.length < 2) msg = 'Enter the name on the card.';
      else if (!mm || !yy || yy.length !== 2 || mm < 1 || mm > 12 || expDate < new Date()) msg = 'Enter a valid, unexpired date (MM/YY).';
      else if (!/^\d{3,4}$/.test(cvv)) msg = 'Enter a valid CVV.';
      err.textContent = msg;
      if (msg) return;
      // Card details are never stored - only brand + last 4 digits for the receipt
      processPayment(btn, 'Paid', cardBrand(digits) + ' •••• ' + digits.slice(-4));
    };
  }

  // ----- Cash on Delivery slip -----
  function renderCod(o) {
    stepPay.innerHTML = `
      <h3>Cash on Delivery</h3>
      <div class="cod-slip">
        <div class="slip-head">COD SLIP</div>
        <div class="pay-line"><span>Order</span><span>${o.id}</span></div>
        <div class="pay-line"><span>Name</span><span>${esc(o.customer.name)}</span></div>
        <div class="pay-line"><span>Phone</span><span>${esc(o.customer.phone)}</span></div>
        <div class="slip-addr">${esc(o.customer.address)}</div>
        <hr>
        ${itemsHTML(o)}
        <div class="slip-amount"><span>Amount to collect</span><b>${formatPrice(o.total)}</b></div>
      </div>
      <p class="pay-note">Please prepare the exact amount. Payment is made to the rider upon delivery.</p>
      <div class="modal-actions">
        <button class="btn-cancel" id="payBack">Back</button>
        <button class="btn-pay" id="payConfirm">Place Order</button>
      </div>`;
    document.getElementById('payBack').onclick = backToDetails;
    const btn = document.getElementById('payConfirm');
    btn.onclick = () => processPayment(btn, 'Pending', 'Cash on Delivery');
  }

  // ----- Save order + receipt -----
  function finishOrder(status, paymentLabel) {
    const order = Object.assign({}, pendingOrder, { payment: paymentLabel, status });
    delete order.method;
    try {
      const orders = JSON.parse(localStorage.getItem('wsf_orders') || '[]');
      orders.push(order);
      localStorage.setItem('wsf_orders', JSON.stringify(orders));
    } catch (err) { console.error('Could not save order', err); }

    cart = [];
    updateCartUI();
    closeCart();
    ['custName', 'custPhone', 'custAddress'].forEach(id => document.getElementById(id).value = '');
    renderReceipt(order);
    showStep('receipt');
  }

  function renderReceipt(o) {
    const isCod = o.payment === 'Cash on Delivery';
    const when = new Date(o.date).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });
    stepReceipt.innerHTML = `
      <div class="receipt">
        <div class="r-head"><b>WE SO FLY</b><span>Official Receipt</span></div>
        <div class="r-status ${isCod ? 'cod' : 'paid'}">${isCod ? 'PAY ON DELIVERY' : 'PAID'}</div>
        <div class="r-line"><span>Order No.</span><span>${o.id}</span></div>
        <div class="r-line"><span>Date</span><span>${when}</span></div>
        <div class="r-line"><span>Payment</span><span>${esc(o.payment)}</span></div>
        <div class="r-sep"></div>
        <div class="r-line"><span>Customer</span><span>${esc(o.customer.name)}</span></div>
        <div class="r-line"><span>Phone</span><span>${esc(o.customer.phone)}</span></div>
        <div class="r-addr">${esc(o.customer.address)}</div>
        <div class="r-sep"></div>
        ${o.items.map(i => `<div class="r-line"><span>${esc(i.title)} × ${i.quantity}</span><span>${formatPrice(i.price * i.quantity)}</span></div>`).join('')}
        <div class="r-sep"></div>
        <div class="r-line r-total"><span>${isCod ? 'AMOUNT DUE' : 'TOTAL PAID'}</span><span>${formatPrice(o.total)}</span></div>
        <div class="r-thanks">Thank you for flying with us!</div>
      </div>
      <div class="modal-actions">
        <button class="btn-cancel" id="printReceipt">Print / Save PDF</button>
        <button class="btn-pay" id="doneBtn">Done</button>
      </div>`;
    document.getElementById('printReceipt').onclick = () => window.print();
    document.getElementById('doneBtn').onclick = () => checkoutModal.classList.remove('show');
  }

  // Initialize
  renderProducts();
  updateCartUI();
})();