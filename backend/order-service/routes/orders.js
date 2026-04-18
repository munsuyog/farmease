// routes/orders.js
const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const axios = require('axios');

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://auth-service:3000';
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:3003';

// Auth middleware
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    
    const response = await axios.post(`${AUTH_SERVICE_URL}/api/auth/verify`, { token });
    if (response.data.valid) {
      req.user = response.data.user;
      next();
    } else {
      return res.status(401).json({ error: 'Invalid token' });
    }
  } catch (error) {
    return res.status(401).json({ error: 'Authentication failed' });
  }
};

// Create order
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { items, shippingAddress, paymentDetails, notes } = req.body;
    
    // Calculate order summary
    const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
    const deliveryCharges = subtotal > 500 ? 0 : 50;
    const tax = subtotal * 0.05; // 5% tax
    const discount = 0;
    const totalAmount = subtotal + deliveryCharges + tax - discount;
    
    const order = await Order.create({
      consumerId: req.user.id,
      consumerName: req.user.name,
      consumerEmail: req.user.email,
      consumerPhone: shippingAddress.phone,
      items,
      orderSummary: { subtotal, deliveryCharges, tax, discount, totalAmount },
      shippingAddress,
      paymentDetails,
      notes,
      statusHistory: [{ status: 'placed', note: 'Order placed successfully' }]
    });
    
    // Update product stock
    for (const item of items) {
      try {
        await axios.patch(
          `${PRODUCT_SERVICE_URL}/api/products/${item.productId}/stock`,
          { quantity: item.quantity, action: 'reduce', reason: `Order ${order.orderId}` },
          { headers: { Authorization: req.headers.authorization } }
        );
      } catch (error) {
        console.error(`Failed to update stock for product ${item.productId}`);
      }
    }
    
    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get order by ID
router.get('/:orderId', authMiddleware, async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    
    if (!order) return res.status(404).json({ error: 'Order not found' });
    
    // Check authorization
    if (req.user.role === 'consumer' && order.consumerId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    if (req.user.role === 'farmer') {
      const isFarmerOrder = order.items.some(item => item.farmerId.toString() === req.user.id);
      if (!isFarmerOrder) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user orders
router.get('/user/my-orders', authMiddleware, async (req, res) => {
  try {
    const { status, limit = 20, page = 1 } = req.query;
    
    let query;
    if (req.user.role === 'consumer') {
      query = { consumerId: req.user.id };
    } else if (req.user.role === 'farmer') {
      query = { 'items.farmerId': req.user.id };
    } else {
      return res.status(403).json({ error: 'Invalid role' });
    }
    
    if (status) query.orderStatus = status;
    
    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Order.countDocuments(query);
    
    res.json({
      orders,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update order status
router.patch('/:orderId/status', authMiddleware, async (req, res) => {
  try {
    const { status, note } = req.body;
    
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    
    // Authorization check for farmers
    if (req.user.role === 'farmer') {
      const isFarmerOrder = order.items.some(item => item.farmerId.toString() === req.user.id);
      if (!isFarmerOrder) return res.status(403).json({ error: 'Access denied' });
    }
    
    order.orderStatus = status;
    order.statusHistory.push({
      status,
      note: note || `Status updated to ${status}`,
      updatedBy: req.user.role
    });
    
    if (status === 'delivered') {
      order.delivery.actualDelivery = new Date();
    }
    
    await order.save();
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cancel order
router.patch('/:orderId/cancel', authMiddleware, async (req, res) => {
  try {
    const { reason } = req.body;
    
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    
    if (req.user.role === 'consumer' && order.consumerId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    if (['shipped', 'delivered'].includes(order.orderStatus)) {
      return res.status(400).json({ error: 'Cannot cancel order at this stage' });
    }
    
    order.orderStatus = 'cancelled';
    order.cancellationReason = reason;
    order.cancelledBy = req.user.role;
    order.cancelledAt = new Date();
    order.statusHistory.push({ status: 'cancelled', note: reason || 'Order cancelled' });
    
    await order.save();
    
    // Restore product stock
    for (const item of order.items) {
      try {
        await axios.patch(
          `${PRODUCT_SERVICE_URL}/api/products/${item.productId}/stock`,
          { quantity: item.quantity, action: 'add', reason: `Order ${order.orderId} cancelled` },
          { headers: { Authorization: req.headers.authorization } }
        );
      } catch (error) {
        console.error(`Failed to restore stock for product ${item.productId}`);
      }
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update delivery details
router.patch('/:orderId/delivery', authMiddleware, async (req, res) => {
  try {
    const { partnerId, partnerName, trackingId, estimatedDelivery, deliveryPersonName, deliveryPersonPhone } = req.body;
    
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    
    order.delivery = {
      ...order.delivery,
      partnerId,
      partnerName,
      trackingId,
      estimatedDelivery,
      deliveryPersonName,
      deliveryPersonPhone
    };
    
    await order.save();
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get order statistics
router.get('/stats/summary', authMiddleware, async (req, res) => {
  try {
    let matchQuery;
    if (req.user.role === 'consumer') {
      matchQuery = { consumerId: new mongoose.Types.ObjectId(req.user.id) };
    } else if (req.user.role === 'farmer') {
      matchQuery = { 'items.farmerId': new mongoose.Types.ObjectId(req.user.id) };
    }
    
    const stats = await Order.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalAmount: { $sum: '$orderSummary.totalAmount' },
          pendingOrders: { $sum: { $cond: [{ $eq: ['$orderStatus', 'placed'] }, 1, 0] } },
          confirmedOrders: { $sum: { $cond: [{ $eq: ['$orderStatus', 'confirmed'] }, 1, 0] } },
          shippedOrders: { $sum: { $cond: [{ $eq: ['$orderStatus', 'shipped'] }, 1, 0] } },
          deliveredOrders: { $sum: { $cond: [{ $eq: ['$orderStatus', 'delivered'] }, 1, 0] } },
          cancelledOrders: { $sum: { $cond: [{ $eq: ['$orderStatus', 'cancelled'] }, 1, 0] } }
        }
      }
    ]);
    
    res.json(stats[0] || { totalOrders: 0, totalAmount: 0 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
