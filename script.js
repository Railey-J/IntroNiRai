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
    return '$' + value.toFixed(2);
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

  // Checkout Modal Logic
  checkoutBtn.addEventListener('click', () => {
    if (cart.length === 0) return;
    checkoutModal.classList.add('show');
  });

  cancelModalBtn.addEventListener('click', () => {
    if (isProcessing) return;
    checkoutModal.classList.remove('show');
  });

  checkoutModal.addEventListener('click', (e) => {
    if (e.target === checkoutModal && !isProcessing) {
      checkoutModal.classList.remove('show');
    }
  });

  // Process Payment Simulation
  confirmPaymentBtn.addEventListener('click', () => {
    if (isProcessing) return;
    isProcessing = true;
    confirmPaymentBtn.disabled = true;
    confirmPaymentBtn.textContent = 'Processing...';

    const method = document.querySelector('input[name="payment"]:checked').value;
    const methodName = method === 'card' ? 'Card' : (method === 'paypal' ? 'PayPal' : 'Apple Pay');

    setTimeout(() => {
      const amountPaid = getCartTotal();
      cart = [];
      updateCartUI();
      
      checkoutModal.classList.remove('show');
      closeCart();
      
      isProcessing = false;
      confirmPaymentBtn.disabled = false;
      confirmPaymentBtn.textContent = 'Pay Now';
      
      showToast(`Payment of ${formatPrice(amountPaid)} via ${methodName} successful!`);
    }, 1500);
  });

  // Initialize
  renderProducts();
  updateCartUI();
})();