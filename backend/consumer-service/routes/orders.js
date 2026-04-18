

// routes/orders.js

const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// Create order
router.post('/create', async (req, res) => {
  try {
    const { items, shippingAddress, totalAmount } = req.body;
    
    const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    
    const order = await Order.create({
      orderId,
      consumerId: req.user.id,
      items,
      shippingAddress,
      totalAmount,
      statusHistory: [{ status: 'placed', note: 'Order placed successfully' }]
    });
    
    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create payment intent
router.post('/create-payment-intent', async (req, res) => {
  try {
    const { amount } = req.body;
    
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'inr',
      metadata: { consumerId: req.user.id }
    });
    
    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update payment status
router.patch('/:orderId/payment', async (req, res) => {
  try {
    const { transactionId, stripePaymentIntentId, status } = req.body;
    
    const order = await Order.findOneAndUpdate(
      { orderId: req.params.orderId, consumerId: req.user.id },
      {
        'paymentDetails.transactionId': transactionId,
        'paymentDetails.stripePaymentIntentId': stripePaymentIntentId,
        'paymentDetails.status': status,
        'paymentDetails.method': 'stripe',
        orderStatus: status === 'completed' ? 'confirmed' : 'placed'
      },
      { new: true }
    );
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    if (status === 'completed') {
      order.statusHistory.push({ 
        status: 'confirmed', 
        note: 'Payment received and order confirmed' 
      });
      await order.save();
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get consumer orders
router.get('/', async (req, res) => {
  try {
    const { status, limit = 20, page = 1 } = req.query;
    const query = { consumerId: req.user.id };
    
    if (status) {
      query.orderStatus = status;
    }
    
    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Order.countDocuments(query);
    
    res.json({
      orders,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get order details
router.get('/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({ 
      orderId: req.params.orderId, 
      consumerId: req.user.id 
    });
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cancel order
router.patch('/:orderId/cancel', async (req, res) => {
  try {
    const order = await Order.findOne({ 
      orderId: req.params.orderId, 
      consumerId: req.user.id 
    });
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    if (['shipped', 'delivered'].includes(order.orderStatus)) {
      return res.status(400).json({ error: 'Cannot cancel order at this stage' });
    }
    
    order.orderStatus = 'cancelled';
    order.statusHistory.push({ status: 'cancelled', note: 'Cancelled by consumer' });
    await order.save();
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

