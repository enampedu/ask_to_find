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

function generateOrderId() {
  return 'ORD' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
}

app.get('/api/products', (req, res) => {
  res.json(readJSON('products.json'));
});

app.get('/api/posts', (req, res) => {
  res.json(readJSON('posts.json'));
});

app.get('/api/subscriptions', (req, res) => {
  res.json(readJSON('subscriptions.json'));
});

app.post('/api/checkout', (req, res) => {
  const { items, customer } = req.body || {};
  const products = readJSON('products.json');
  
  // Validate items
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Your cart is empty' });
  }
  
  // Calculate total and validate all items
  let total = 0;
  const orderItems = [];
  
  for (const it of items) {
    const p = products.find(x => x.id === it.id);
    if (!p) {
      return res.status(400).json({ success: false, message: 'Invalid product: ' + it.id });
    }
    const itemTotal = p.price * (it.quantity || 1);
    total += itemTotal;
    orderItems.push({
      id: p.id,
      title: p.title,
      quantity: it.quantity || 1,
      price: p.price,
      subtotal: itemTotal
    });
  }
  
  // Validate customer data
  if (!customer || !customer.email || !customer.name) {
    return res.status(400).json({ success: false, message: 'Please provide valid customer details' });
  }
  
  // Tax calculation (10%)
  const tax = Math.round(total * 0.1);
  const finalTotal = total + tax;
  
  // Generate order ID
  const orderId = generateOrderId();
  
  // In a real application, you would:
  // 1. Create a payment intent with Stripe/PayPal
  // 2. Save the order to a database
  // 3. Send a confirmation email
  // 4. Process the payment
  
  // For this demo, we'll just return success
  res.json({
    success: true,
    orderId: orderId,
    subtotal: total,
    tax: tax,
    total: finalTotal,
    items: orderItems,
    customer: customer,
    timestamp: new Date().toISOString(),
    message: 'Order placed successfully. A confirmation has been sent to ' + customer.email
  });
});

app.post('/api/subscribe', (req, res) => {
  const { planId, planName, price, period, customer } = req.body || {};
  const subscriptions = readJSON('subscriptions.json');
  
  // Validate plan
  const plan = subscriptions.find(p => p.id === planId);
  if (!plan) {
    return res.status(400).json({ success: false, message: 'Invalid subscription plan' });
  }
  
  // Validate customer data
  if (!customer || !customer.email || !customer.name || !customer.company) {
    return res.status(400).json({ success: false, message: 'Please provide valid customer details' });
  }
  
  // Validate price
  if (!price || price <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid price' });
  }
  
  // Generate subscription ID
  const subscriptionId = 'SUB' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
  
  // Calculate next billing date
  const nextBillingDate = new Date();
  if (period === 'year') {
    nextBillingDate.setFullYear(nextBillingDate.getFullYear() + 1);
  } else {
    nextBillingDate.setMonth(nextBillingDate.getMonth() + 1);
  }
  
  res.json({
    success: true,
    subscriptionId: subscriptionId,
    planId: planId,
    planName: planName,
    price: price,
    period: period,
    customer: customer,
    startDate: new Date().toISOString(),
    nextBillingDate: nextBillingDate.toISOString(),
    status: 'active',
    message: 'Subscription activated successfully. Welcome!'
  });
});

app.post('/api/upgrade-subscription', (req, res) => {
  const { subscriptionId, newPlanId } = req.body;
  const subscriptions = readJSON('subscriptions.json');
  
  const newPlan = subscriptions.find(p => p.id === newPlanId);
  if (!newPlan) {
    return res.status(400).json({ success: false, message: 'Invalid plan ID' });
  }
  
  res.json({
    success: true,
    subscriptionId: subscriptionId,
    planId: newPlanId,
    planName: newPlan.name,
    price: newPlan.monthlyPrice,
    message: 'Subscription upgraded successfully'
  });
});

app.post('/api/subscription-action', (req, res) => {
  const { subscriptionId, action } = req.body;
  
  if (!['pause', 'skip', 'cancel'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Invalid action' });
  }
  
  const statusMap = {
    pause: 'paused',
    skip: 'skipped_next_billing',
    cancel: 'cancelled'
  };
  
  res.json({
    success: true,
    subscriptionId: subscriptionId,
    action: action,
    status: statusMap[action],
    message: `Subscription ${action}ed successfully`
  });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
