const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));

const dataDir = path.join(__dirname, 'data');

function readJSON(filename) {
  try {
    const raw = fs.readFileSync(path.join(dataDir, filename), 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    return [];
  }
}

app.get('/api/products', (req, res) => {
  res.json(readJSON('products.json'));
});

app.get('/api/posts', (req, res) => {
  res.json(readJSON('posts.json'));
});

app.post('/api/checkout', (req, res) => {
  // Simple mock checkout: validate items and return success
  const { items } = req.body || {};
  const products = readJSON('products.json');
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'No items in cart' });
  }
  let total = 0;
  for (const it of items) {
    const p = products.find(x => x.id === it.id);
    if (!p) return res.status(400).json({ error: 'Invalid product id ' + it.id });
    total += p.price * (it.quantity || 1);
  }
  // In a real app you'd create a Stripe/PayPal session here.
  res.json({ success: true, total });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
