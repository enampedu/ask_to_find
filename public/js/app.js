async function api(path, opts) {
  const res = await fetch('/api' + path, opts);
  return res.json();
}

function formatPrice(cents) {
  return '$' + (cents/100).toFixed(2);
}

// Shop
async function loadProducts() {
  const el = document.getElementById('products');
  if (!el) return;
  const products = await api('/products');
  el.innerHTML = products.map(p => `
    <div class="card">
      <h4>${p.title}</h4>
      <p class="muted">${p.description}</p>
      <div class="price">${formatPrice(p.price)}</div>
      <button data-id="${p.id}" class="add">Add to cart</button>
    </div>
  `).join('');
  document.querySelectorAll('button.add').forEach(b => b.addEventListener('click', e => {
    const id = e.target.getAttribute('data-id');
    addToCart(id);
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
        <a href="#" data-id="${p.id}" class="read">Read More</a>
      </div>
    </article>
  `).join('');
  document.querySelectorAll('a.read').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const id = e.target.getAttribute('data-id');
    const posts = window.__posts || [];
    const p = posts.find(x => x.id === id);
    if (p) alert(p.title + "\n\nBy " + p.author + " — " + p.date + "\n\n" + p.content);
  }));
}

// Cart persistence in localStorage
function getCart() { return JSON.parse(localStorage.getItem('cart')||'[]'); }
function saveCart(c) { localStorage.setItem('cart', JSON.stringify(c)); }

async function addToCart(id) {
  const products = await api('/products');
  const p = products.find(x => x.id === id);
  if (!p) return alert('Product not found');
  const cart = getCart();
  const entry = cart.find(x => x.id === id);
  if (entry) entry.quantity += 1; else cart.push({ id, quantity: 1 });
  saveCart(cart);
  alert('Added to cart');
}

async function renderCart() {
  const el = document.getElementById('cart');
  if (!el) return;
  const cart = getCart();
  const products = await api('/products');
  if (cart.length === 0) { el.innerHTML = '<p>Your cart is empty.</p>'; return; }
  let total = 0;
  el.innerHTML = cart.map(item => {
    const p = products.find(x => x.id === item.id) || { title:'Unknown', price:0 };
    total += p.price * item.quantity;
    return `
      <div class="card">
        <h4>${p.title}</h4>
        <div>Qty: ${item.quantity}</div>
        <div class="price">${formatPrice(p.price * item.quantity)}</div>
      </div>`;
  }).join('');
  const btn = document.createElement('button');
  btn.textContent = 'Checkout (demo)';
  btn.addEventListener('click', async () => {
    const res = await fetch('/api/checkout', { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({ items: cart }) });
    const data = await res.json();
    document.getElementById('checkout-result').textContent = JSON.stringify(data);
    if (data.success) { localStorage.removeItem('cart'); renderCart(); }
  });
  el.appendChild(btn);
}

// Init page-specific loaders
document.addEventListener('DOMContentLoaded', async () => {
  // preload posts to window for demo read
  const posts = await api('/posts');
  window.__posts = posts;
  loadProducts();
  loadPosts();
  renderCart();
});
