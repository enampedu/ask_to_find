async function api(path, opts) {
  const res = await fetch('/api' + path, opts);
  return res.json();
}

function formatPrice(cents) {
  return '$' + (cents/100).toFixed(2);
}

// Toast notification utility
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = 'toast show ' + type;
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// Update cart badge
function updateCartBadge() {
  const cart = getCart();
  const badge = document.getElementById('cart-badge');
  if (badge) {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-flex' : 'none';
  }
}

// Shop
async function loadProducts() {
  const el = document.getElementById('products');
  if (!el) return;
  const products = await api('/products');
  el.innerHTML = products.map(p => `
    <div class="package-card">
      <div class="package-icon">📦</div>
      <h3>${p.title}</h3>
      <p class="package-description">${p.description}</p>
      <div class="package-price">${formatPrice(p.price)}</div>
      <div class="package-features">
        <span class="feature">✓ Professional Delivery</span>
        <span class="feature">✓ Expert Team</span>
        <span class="feature">✓ Full Support</span>
      </div>
      <button data-id="${p.id}" class="btn primary add-to-cart-btn">Add to Cart</button>
    </div>
  `).join('');
  document.querySelectorAll('button.add-to-cart-btn').forEach(b => b.addEventListener('click', e => {
    const id = e.target.getAttribute('data-id');
    const productEl = e.target.closest('.package-card');
    const title = productEl.querySelector('h3').textContent;
    addToCart(id, title);
  }));
}

// Blog
async function loadPosts() {
  const el = document.getElementById('posts');
  if (!el) return;
  const posts = await api('/posts');
  el.innerHTML = posts.map(p => `
    <article class="card post-card">
      <div class="featured"><img src="${p.image || '/css/placeholder.png'}" alt="${p.title}"></div>
      <div class="content">
        <h3>${p.title}</h3>
        <div class="meta"><span class="author">${p.author}</span><span class="sep">•</span><span class="readtime">${p.readTime} min read</span></div>
        <p class="muted">${p.excerpt}</p>
        <a href="/post.html?id=${p.id}" class="read">Read More</a>
      </div>
    </article>
  `).join('');
  
}

// Cart persistence in localStorage
function getCart() { return JSON.parse(localStorage.getItem('cart')||'[]'); }
function saveCart(c) { localStorage.setItem('cart', JSON.stringify(c)); }

async function addToCart(id, title = '') {
  const products = await api('/products');
  const p = products.find(x => x.id === id);
  if (!p) return showToast('Product not found', 'error');
  const cart = getCart();
  const entry = cart.find(x => x.id === id);
  if (entry) {
    entry.quantity += 1;
  } else {
    cart.push({ id, quantity: 1 });
  }
  saveCart(cart);
  updateCartBadge();
  showToast(`${title || p.title} added to cart`, 'success');
}

async function removeFromCart(id) {
  const cart = getCart();
  const index = cart.findIndex(x => x.id === id);
  if (index > -1) {
    cart.splice(index, 1);
    saveCart(cart);
    updateCartBadge();
    renderCart();
    showToast('Item removed from cart', 'success');
  }
}

async function updateQuantity(id, quantity) {
  const cart = getCart();
  const entry = cart.find(x => x.id === id);
  if (entry) {
    if (quantity <= 0) {
      removeFromCart(id);
    } else {
      entry.quantity = quantity;
      saveCart(cart);
      updateCartBadge();
      renderCart();
    }
  }
}

async function renderCart() {
  const el = document.getElementById('cart');
  if (!el) return;
  const cart = getCart();
  const products = await api('/products');
  
  if (cart.length === 0) { 
    el.innerHTML = '<div class="empty-cart"><p>Your cart is empty</p><a href="/shop.html" class="btn primary">Browse Packages</a></div>'; 
    updateSummary(0, products, []);
    return; 
  }
  
  let total = 0;
  const cartHTML = cart.map(item => {
    const p = products.find(x => x.id === item.id) || { title:'Unknown', price:0 };
    total += p.price * item.quantity;
    return `
      <div class="cart-item">
        <div class="cart-item-info">
          <h4>${p.title}</h4>
          <p class="cart-item-price">${formatPrice(p.price)}</p>
        </div>
        <div class="cart-item-controls">
          <button class="qty-btn qty-minus" data-id="${item.id}">−</button>
          <input type="number" min="1" value="${item.quantity}" data-id="${item.id}" class="qty-input">
          <button class="qty-btn qty-plus" data-id="${item.id}">+</button>
        </div>
        <div class="cart-item-subtotal">${formatPrice(p.price * item.quantity)}</div>
        <button class="cart-item-remove" data-id="${item.id}">✕</button>
      </div>`;
  }).join('');
  
  el.innerHTML = cartHTML;
  
  // Attach event listeners
  document.querySelectorAll('.qty-minus').forEach(btn => {
    btn.addEventListener('click', e => {
      const id = e.target.getAttribute('data-id');
      const entry = cart.find(x => x.id === id);
      if (entry) updateQuantity(id, entry.quantity - 1);
    });
  });
  
  document.querySelectorAll('.qty-plus').forEach(btn => {
    btn.addEventListener('click', e => {
      const id = e.target.getAttribute('data-id');
      const entry = cart.find(x => x.id === id);
      if (entry) updateQuantity(id, entry.quantity + 1);
    });
  });
  
  document.querySelectorAll('.qty-input').forEach(input => {
    input.addEventListener('change', e => {
      const id = e.target.getAttribute('data-id');
      const qty = parseInt(e.target.value) || 1;
      updateQuantity(id, Math.max(1, qty));
    });
  });
  
  document.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', e => {
      const id = e.target.getAttribute('data-id');
      removeFromCart(id);
    });
  });
  
  updateSummary(total, products, cart);
}

function updateSummary(subtotal, products, cart) {
  const subtotalEl = document.getElementById('subtotal');
  const taxEl = document.getElementById('tax');
  const totalEl = document.getElementById('total');
  
  if (!subtotalEl) return;
  
  const tax = Math.round(subtotal * 0.1);
  const total = subtotal + tax;
  
  subtotalEl.textContent = formatPrice(subtotal);
  taxEl.textContent = formatPrice(tax);
  totalEl.textContent = formatPrice(total);
}

// Checkout form handling
function initCheckoutForm() {
  const form = document.getElementById('checkout-form');
  if (!form) return;
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cart = getCart();
    
    if (cart.length === 0) {
      showToast('Your cart is empty', 'error');
      return;
    }
    
    const formData = new FormData(form);
    const name = formData.get('name') || form.querySelector('input[type="text"]').value;
    const email = form.querySelector('input[type="email"]').value;
    const phone = form.querySelector('input[type="tel"]').value;
    
    const btn = form.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Processing...';
    
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ items: cart, customer: { name, email, phone } })
      });
      const data = await res.json();
      
      if (data.success) {
        localStorage.removeItem('cart');
        updateCartBadge();
        document.getElementById('checkout-result').innerHTML = `
          <div class="checkout-success">
            <div class="success-icon">✓</div>
            <h2>Order Confirmed!</h2>
            <p>Thank you for your purchase. Order #${data.orderId}</p>
            <p>A confirmation email has been sent to ${email}</p>
            <a href="/shop.html" class="btn primary">Continue Shopping</a>
          </div>
        `;
        form.reset();
        document.getElementById('cart').innerHTML = '<div class="empty-cart"><p>Your cart is empty</p></div>';
        updateSummary(0, [], []);
        showToast('Order placed successfully!', 'success');
      } else {
        showToast(data.message || 'Checkout failed', 'error');
      }
    } catch (err) {
      showToast('Error processing order: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  });
}

// Subscriptions
let selectedSubscription = null;

async function loadSubscriptions() {
  const el = document.getElementById('subscriptions');
  if (!el) return;
  
  const subscriptions = await api('/subscriptions');
  const isAnnual = document.getElementById('billing-toggle')?.checked || false;
  
  el.innerHTML = subscriptions.map(plan => {
    const price = isAnnual ? plan.annualPrice : plan.monthlyPrice;
    const period = isAnnual ? 'year' : 'month';

    // compute savings compared to monthly * 12
    const yearlyFromMonthly = plan.monthlyPrice * 12;
    const savingCents = Math.max(0, yearlyFromMonthly - (plan.annualPrice || yearlyFromMonthly));
    const savingPercent = yearlyFromMonthly > 0 ? Math.round((savingCents / yearlyFromMonthly) * 100) : 0;

    const savingsHTML = isAnnual
      ? `<div class="plan-savings">You save ${formatPrice(savingCents)} (${savingPercent}%)</div>`
      : `<div class="plan-savings--hint">Billed monthly — save ${savingPercent}% if billed annually</div>`;

    return `
      <div class="subscription-card ${plan.highlighted ? 'highlighted' : ''}">
        ${plan.highlighted ? '<div class="popular-badge">MOST POPULAR</div>' : ''}
        <div class="plan-icon">${plan.icon}</div>
        <h3>${plan.name}</h3>
        <p class="plan-description">${plan.description}</p>
        <div class="plan-price">
          <span class="price-amount">${formatPrice(price)}</span>
          <span class="price-period">/${period}</span>
        </div>
        ${savingsHTML}
        <ul class="plan-features">
          ${plan.features.map(f => `<li>✓ ${f}</li>`).join('')}
        </ul>
        <button class="btn primary subscribe-btn" data-id="${plan.id}" data-name="${plan.name}">
          Subscribe Now
        </button>
      </div>
    `;
  }).join('');
  
  // Attach subscribe button listeners
  document.querySelectorAll('.subscribe-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const id = e.target.getAttribute('data-id');
      const name = e.target.getAttribute('data-name');
      openSubscriptionModal(id, name);
    });
  });
}

async function openSubscriptionModal(planId, planName) {
  const subscriptions = await api('/subscriptions');
  const plan = subscriptions.find(p => p.id === planId);
  
  if (!plan) return;
  
  selectedSubscription = plan;
  const modal = document.getElementById('subscription-modal');
  const isAnnual = document.getElementById('billing-toggle')?.checked || false;
  const price = isAnnual ? plan.annualPrice : plan.monthlyPrice;
  const period = isAnnual ? 'year' : 'month';
  
  document.getElementById('modal-plan-name').textContent = planName;
  document.getElementById('modal-plan-details').innerHTML = `
    <div class="plan-detail-item">
      <strong>${plan.name}</strong>
      <p>${plan.description}</p>
    </div>
    <div class="plan-detail-item">
      <strong>Price</strong>
      <p class="detail-price">${formatPrice(price)} / ${period}</p>
    </div>
    <div class="plan-detail-item">
      <strong>What's Included</strong>
      <ul class="detail-features">
        ${plan.features.map(f => `<li>✓ ${f}</li>`).join('')}
      </ul>
    </div>
  `;
  
  modal.classList.remove('hidden');
}

function closeSubscriptionModal() {
  document.getElementById('subscription-modal').classList.add('hidden');
  selectedSubscription = null;
}

function initSubscriptionForm() {
  const form = document.getElementById('subscription-form');
  if (!form) return;
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!selectedSubscription) {
      showToast('Please select a plan', 'error');
      return;
    }
    
    const fullname = form.querySelector('input[name="fullname"]')?.value;
    const email = form.querySelector('input[name="email"]')?.value;
    const company = form.querySelector('input[name="company"]')?.value;
    const phone = form.querySelector('input[name="phone"]')?.value;
    
    if (!fullname || !email || !company || !phone) {
      showToast('Please fill in all customer details', 'error');
      return;
    }
    
    const isAnnual = document.getElementById('billing-toggle')?.checked || false;
    const price = isAnnual ? selectedSubscription.annualPrice : selectedSubscription.monthlyPrice;
    const period = isAnnual ? 'year' : 'month';
    
    const btn = form.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Processing...';
    
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          planId: selectedSubscription.id,
          planName: selectedSubscription.name,
          price: price,
          period: period,
          customer: { name: fullname, email, company, phone }
        })
      });
      
      const data = await res.json();
      
      if (data.success) {
        closeSubscriptionModal();
        form.reset();
        showSubscriptionSuccess(data, email);
        showToast('Subscription activated successfully!', 'success');
      } else {
        showToast(data.message || 'Subscription failed', 'error');
      }
    } catch (err) {
      showToast('Error processing subscription: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  });
  
  // Modal close buttons
  document.querySelector('.modal-close')?.addEventListener('click', closeSubscriptionModal);
  document.getElementById('subscription-modal')?.addEventListener('click', e => {
    if (e.target.id === 'subscription-modal') closeSubscriptionModal();
  });
}

function showSubscriptionSuccess(data, email) {
  const successEl = document.getElementById('subscription-success');
  document.getElementById('success-message').textContent = 
    `Your ${data.planName} subscription is now active! Confirmation sent to ${email}`;
  
  document.getElementById('success-details').innerHTML = `
    <div class="success-item">
      <span>Subscription ID:</span>
      <strong>${data.subscriptionId}</strong>
    </div>
    <div class="success-item">
      <span>Price:</span>
      <strong>${formatPrice(data.price)} / ${data.period}</strong>
    </div>
    <div class="success-item">
      <span>Plan:</span>
      <strong>${data.planName}</strong>
    </div>
    <div class="success-item">
      <span>Start Date:</span>
      <strong>${new Date().toLocaleDateString()}</strong>
    </div>
  `;
  
  // Store subscription data in localStorage
  const subscriptions = JSON.parse(localStorage.getItem('subscriptions') || '[]');
  subscriptions.push(data);
  localStorage.setItem('subscriptions', JSON.stringify(subscriptions));
  
  // Also store as active subscription
  localStorage.setItem('activeSubscription', JSON.stringify(data));
  
  successEl.classList.remove('hidden');
  setTimeout(() => {
    successEl.scrollIntoView({ behavior: 'smooth' });
    // Redirect to account page after 3 seconds
    setTimeout(() => {
      window.location.href = '/account.html?section=subscriptions';
    }, 3000);
  }, 100);
}

function initBillingToggle() {
  const toggle = document.getElementById('billing-toggle');
  if (!toggle) return;
  
  toggle.addEventListener('change', () => {
    loadSubscriptions();
  });
}

// Subscription Management
async function loadActiveSubscriptions() {
  const container = document.getElementById('active-subscriptions');
  if (!container) return;
  
  const subscriptions = JSON.parse(localStorage.getItem('subscriptions') || '[]');
  const allPlans = await api('/subscriptions');
  
  if (subscriptions.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p>No active subscriptions</p>
        <a href="/subscription.html" class="btn primary">Browse Plans</a>
      </div>
    `;
    return;
  }
  
  container.innerHTML = subscriptions.map(sub => {
    const plan = allPlans.find(p => p.id === sub.planId);
    const nextBilling = new Date(sub.nextBillingDate);
    const daysUntilBilling = Math.ceil((nextBilling - new Date()) / (1000 * 60 * 60 * 24));
    
    return `
      <div class="subscription-item">
        <div class="subscription-item-header">
          <h4>${sub.planName}</h4>
          <span class="status-badge active">Active</span>
        </div>
        <div class="subscription-item-details">
          <div class="detail">
            <span class="label">Subscription ID</span>
            <span class="value">${sub.subscriptionId}</span>
          </div>
          <div class="detail">
            <span class="label">Current Price</span>
            <span class="value">${formatPrice(sub.price)} / ${sub.period}</span>
          </div>
          <div class="detail">
            <span class="label">Status</span>
            <span class="value">Active</span>
          </div>
          <div class="detail">
            <span class="label">Next Billing</span>
            <span class="value">${nextBilling.toLocaleDateString()} (in ${daysUntilBilling} days)</span>
          </div>
        </div>
        <div class="subscription-item-actions">
          <button class="btn primary small" onclick="openUpgradeModal('${sub.planId}')">Upgrade</button>
          <button class="btn secondary small" onclick="openPauseCancelModal('${sub.subscriptionId}')">Manage</button>
        </div>
      </div>
    `;
  }).join('');
}

async function openUpgradeModal(currentPlanId) {
  const allPlans = await api('/subscriptions');
  const currentPlan = allPlans.find(p => p.id === currentPlanId);
  const upgradablePlans = allPlans.filter(p => p.price > currentPlan.price);
  
  if (upgradablePlans.length === 0) {
    showToast('You are already on the highest tier', 'info');
    return;
  }
  
  const modal = document.getElementById('upgrade-modal');
  
  document.getElementById('current-plan-info').innerHTML = `
    <div class="plan-comparison">
      <h4>Current Plan</h4>
      <div class="plan-info">
        <h5>${currentPlan.name}</h5>
        <p>${formatPrice(currentPlan.monthlyPrice)} / month</p>
      </div>
    </div>
  `;
  
  document.getElementById('upgrade-new-plan-info').innerHTML = `
    <div class="plan-options">
      <h4>Choose Upgrade Plan</h4>
      ${upgradablePlans.map(plan => `
        <div class="upgrade-option" onclick="selectUpgradePlan('${plan.id}')">
          <input type="radio" name="upgrade-plan" value="${plan.id}">
          <div class="upgrade-option-content">
            <h5>${plan.name}</h5>
            <p>${formatPrice(plan.monthlyPrice)} / month</p>
            <small>⬆ ${((plan.monthlyPrice - currentPlan.monthlyPrice) / 100).toFixed(2)} / month increase</small>
          </div>
        </div>
      `).join('')}
    </div>
  `;
  
  modal.classList.remove('hidden');
}

function selectUpgradePlan(planId) {
  document.querySelector(`input[value="${planId}"]`).checked = true;
}

async function confirmUpgrade() {
  const selectedPlan = document.querySelector('input[name="upgrade-plan"]:checked')?.value;
  if (!selectedPlan) {
    showToast('Please select a plan', 'error');
    return;
  }
  
  const subscriptions = JSON.parse(localStorage.getItem('subscriptions') || '[]');
  const activeSubscription = subscriptions[0];
  
  try {
    const res = await fetch('/api/upgrade-subscription', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        subscriptionId: activeSubscription.subscriptionId,
        newPlanId: selectedPlan
      })
    });
    
    const data = await res.json();
    
    if (data.success) {
      // Update subscription in localStorage
      activeSubscription.planId = selectedPlan;
      activeSubscription.planName = data.planName;
      activeSubscription.price = data.price;
      localStorage.setItem('subscriptions', JSON.stringify([activeSubscription]));
      
      showToast('Subscription upgraded successfully!', 'success');
      document.getElementById('upgrade-modal').classList.add('hidden');
      loadActiveSubscriptions();
    } else {
      showToast(data.message || 'Upgrade failed', 'error');
    }
  } catch (err) {
    showToast('Error upgrading subscription: ' + err.message, 'error');
  }
}

function openPauseCancelModal(subscriptionId) {
  const modal = document.getElementById('pause-cancel-modal');
  window.currentSubscriptionId = subscriptionId;
  modal.classList.remove('hidden');
}

async function performSubscriptionAction(action) {
  const subscriptionId = window.currentSubscriptionId;
  
  const confirmModal = document.getElementById('confirmation-modal');
  const messages = {
    pause: 'Pause your subscription? You can resume anytime.',
    skip: 'Skip the next billing cycle?',
    cancel: 'Cancel your subscription? This cannot be undone. We will make exit easy, but we value your feedback.'
  };
  
  document.getElementById('confirmation-title').textContent = action.charAt(0).toUpperCase() + action.slice(1) + ' Subscription';
  document.getElementById('confirmation-message').textContent = messages[action];
  
  window.pendingAction = { action, subscriptionId };
  document.getElementById('pause-cancel-modal').classList.add('hidden');
  confirmModal.classList.remove('hidden');
}

async function executeSubscriptionAction() {
  const { action, subscriptionId } = window.pendingAction;
  
  try {
    const res = await fetch('/api/subscription-action', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ subscriptionId, action })
    });
    
    const data = res.json();
    
    if (data.success) {
      const subscriptions = JSON.parse(localStorage.getItem('subscriptions') || '[]');
      subscriptions[0].status = data.status;
      localStorage.setItem('subscriptions', JSON.stringify(subscriptions));
      
      showToast(`Subscription ${action}d successfully`, 'success');
      document.getElementById('confirmation-modal').classList.add('hidden');
      loadActiveSubscriptions();
    } else {
      showToast(data.message || 'Action failed', 'error');
    }
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

async function loadAccountData() {
  const accounts = JSON.parse(localStorage.getItem('userAccount') || '{}');
  if (Object.keys(accounts).length > 0) {
    document.getElementById('profile-name').value = accounts.name || '';
    document.getElementById('profile-email').value = accounts.email || '';
    document.getElementById('profile-company').value = accounts.company || '';
    document.getElementById('profile-phone').value = accounts.phone || '';
  }
}

async function initAccountForm() {
  const form = document.getElementById('profile-form');
  if (!form) return;
  
  await loadAccountData();
  
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const account = {
      name: document.getElementById('profile-name').value,
      email: document.getElementById('profile-email').value,
      company: document.getElementById('profile-company').value,
      phone: document.getElementById('profile-phone').value
    };
    localStorage.setItem('userAccount', JSON.stringify(account));
    showToast('Profile updated successfully', 'success');
  });
}

function initAccountNavigation() {
  const navItems = document.querySelectorAll('.account-nav-item');
  const sections = document.querySelectorAll('.account-section-content');
  
  const urlParams = new URLSearchParams(window.location.search);
  const activeSection = urlParams.get('section') || 'profile';
  
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      const section = e.target.getAttribute('data-section');
      
      // Update active nav item
      navItems.forEach(n => n.classList.remove('active'));
      e.target.classList.add('active');
      
      // Show/hide sections
      sections.forEach(s => s.classList.add('hidden'));
      document.getElementById(`${section}-section`).classList.remove('hidden');
      
      // Load content when switching to subscriptions
      if (section === 'subscriptions') {
        loadAccountSubscriptions();
      }
    });
  });
  
  // Set initial active section
  document.querySelector(`[data-section="${activeSection}"]`)?.click();
}

async function loadAccountSubscriptions() {
  const container = document.getElementById('account-subscriptions');
  if (!container) return;
  
  const subscriptions = JSON.parse(localStorage.getItem('subscriptions') || '[]');
  const allPlans = await api('/subscriptions');
  
  if (subscriptions.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p>No active subscriptions</p>
        <p style="color: var(--muted); margin: 12px 0;">Start your journey with us by choosing a subscription plan.</p>
        <a href="/subscription.html" class="btn primary">Browse Subscription Plans</a>
      </div>
    `;
    return;
  }
  
  container.innerHTML = subscriptions.map(sub => {
    const nextBilling = new Date(sub.nextBillingDate);
    const daysUntilBilling = Math.ceil((nextBilling - new Date()) / (1000 * 60 * 60 * 24));
    
    return `
      <div class="subscription-card-overview">
        <div class="subscription-info">
          <h4>${sub.planName} Plan</h4>
          <p>ID: ${sub.subscriptionId}</p>
          <p>Next billing: ${nextBilling.toLocaleDateString()} (${daysUntilBilling} days)</p>
        </div>
        <div class="subscription-actions-overview">
          <a href="/manage-subscription.html" class="btn primary small">Manage</a>
        </div>
      </div>
    `;
  }).join('');
}

async function loadBillingHistory() {
  const container = document.getElementById('billing-history');
  if (!container) return;
  
  const subscriptions = JSON.parse(localStorage.getItem('subscriptions') || '[]');
  if (subscriptions.length === 0) {
    container.innerHTML = '<p>No billing history</p>';
    return;
  }
  
  // Generate mock billing history
  const billingHistory = [];
  const sub = subscriptions[0];
  const baseDate = new Date(sub.startDate);
  
  for (let i = 0; i < 3; i++) {
    const date = new Date(baseDate);
    date.setMonth(date.getMonth() - i);
    billingHistory.push({
      date: date.toLocaleDateString(),
      amount: sub.price,
      status: i === 0 ? 'Paid' : 'Paid',
      invoice: `INV-${sub.subscriptionId}-${i}`
    });
  }
  
  container.innerHTML = billingHistory.map(bill => `
    <div class="billing-item">
      <div class="billing-date">${bill.date}</div>
      <div class="billing-amount">${formatPrice(bill.amount)}</div>
      <div class="billing-status paid">${bill.status}</div>
      <a href="#" class="billing-invoice">Download</a>
    </div>
  `).join('');
}

// Modal close handlers
function initModalHandlers() {
  const modals = document.querySelectorAll('.modal');
  modals.forEach(modal => {
    const closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
      });
    }
    
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.add('hidden');
      }
    });
  });
  
  // Specific button handlers
  document.getElementById('pause-btn')?.addEventListener('click', () => {
    performSubscriptionAction('pause');
  });
  
  document.getElementById('skip-billing-btn')?.addEventListener('click', () => {
    performSubscriptionAction('skip');
  });
  
  document.getElementById('cancel-btn')?.addEventListener('click', () => {
    performSubscriptionAction('cancel');
  });
  
  document.getElementById('cancel-modal-btn')?.addEventListener('click', () => {
    document.getElementById('confirmation-modal').classList.add('hidden');
  });
  
  document.getElementById('confirm-modal-btn')?.addEventListener('click', executeSubscriptionAction);
  
  document.getElementById('confirm-upgrade-btn')?.addEventListener('click', confirmUpgrade);
  
  document.getElementById('logout-btn')?.addEventListener('click', () => {
    localStorage.removeItem('userAccount');
    localStorage.removeItem('subscriptions');
    localStorage.removeItem('activeSubscription');
    window.location.href = '/';
  });
}

// Init page-specific loaders
document.addEventListener('DOMContentLoaded', async () => {
  // preload posts to window for demo read
  const posts = await api('/posts');
  window.__posts = posts;
  loadProducts();
  loadPosts();
  renderCart();
  initCheckoutForm();
  updateCartBadge();
  loadSubscriptions();
  initSubscriptionForm();
  initBillingToggle();
  // If we're on the single post page, render the post and sidebar offers
  loadPostPage();
  
  // Manage subscription page
  loadActiveSubscriptions();
  
  // Account page
  initAccountForm();
  initAccountNavigation();
  loadBillingHistory();
  initModalHandlers();
});

// Load a single post page and render sidebar packages/subscriptions
async function loadPostPage() {
  const root = document.getElementById('post-root');
  if (!root) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  const posts = await api('/posts');
  const post = posts.find(p => p.id === id);
  if (!post) {
    root.innerHTML = '<p>Post not found.</p>';
    return;
  }

  root.innerHTML = `
    <article class="post-article">
      <h1>${post.title}</h1>
      <div class="post-meta">By ${post.author} • ${post.date}</div>
      <div class="post-body">${post.content}</div>
    </article>
  `;

  const sidebar = document.getElementById('post-sidebar');
  if (!sidebar) return;

  const products = await api('/products');
  const subscriptions = await api('/subscriptions');

  sidebar.innerHTML = `
    <div class="sidebar-section">
      <h4>Recommended Packages</h4>
      ${products.slice(0,3).map(p => `
        <div class="offer-card">
          <div class="offer-title">${p.title}</div>
          <div class="offer-price">${formatPrice(p.price)}</div>
          <a href="/shop.html" class="btn">View</a>
        </div>
      `).join('')}
    </div>

    <div class="sidebar-section">
      <h4>Subscription Plans</h4>
      ${subscriptions.slice(0,3).map(s => `
        <div class="offer-card">
          <div class="offer-title">${s.name}</div>
          <div class="offer-price">${formatPrice(s.monthlyPrice)} / mo</div>
          <a href="/subscription.html" class="btn primary">Subscribe</a>
        </div>
      `).join('')}
    </div>

    <div class="sidebar-section">
      <h4>How this helps</h4>
      <p class="muted">Combine insights from this article with a tailored package and ongoing subscription to accelerate results.</p>
    </div>
  `;
}
