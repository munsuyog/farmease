// routes/inventory.js
const express = require('express');
const router = express.Router();
const InventoryLog = require('../models/InventoryLog');
const Product = require('../models/Product');
const axios = require('axios');
const authMiddleware = require('../middleware/auth');


const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://auth-service:3000';

// Farmer auth middleware
const farmerAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const response = await axios.post(`${AUTH_SERVICE_URL}/api/auth/verify`, { token });
    
    if (response.data.valid && response.data.user.role === 'farmer') {
      req.user = response.data.user;
      next();
    } else {
      return res.status(403).json({ error: 'Farmer access required' });
    }
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Get inventory logs
router.get('/logs', farmerAuth, async (req, res) => {
  try {
    const { productId, action, limit = 50, page = 1 } = req.query;
    
    const query = { farmerId: req.user.id };
    
    if (productId) query.productId = productId;
    if (action) query.action = action;
    
    const logs = await InventoryLog.find(query)
      .populate('productId', 'name productId')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await InventoryLog.countDocuments(query);
    
    res.json({
      logs,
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

// Get inventory summary
router.get('/summary', farmerAuth, async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments({ 
      farmerId: req.user.id, 
      isActive: true 
    });
    
    const activeProducts = await Product.countDocuments({ 
      farmerId: req.user.id, 
      isActive: true, 
      stock: { $gt: 0 } 
    });
    
    const urgentProducts = await Product.countDocuments({ 
      farmerId: req.user.id, 
      isUrgent: true, 
      isActive: true 
    });
    
    const expiredProducts = await Product.countDocuments({ 
      farmerId: req.user.id, 
      isExpired: true 
    });
    
    const lowStockProducts = await Product.countDocuments({ 
      farmerId: req.user.id, 
      isActive: true,
      stock: { $gt: 0, $lte: 10 } 
    });
    
    const totalStockValue = await Product.aggregate([
      { 
        $match: { 
          farmerId: new mongoose.Types.ObjectId(req.user.id), 
          isActive: true 
        } 
      },
      { 
        $group: { 
          _id: null, 
          totalValue: { $sum: { $multiply: ['$stock', '$price'] } } 
        } 
      }
    ]);
    
    res.json({
      totalProducts,
      activeProducts,
      urgentProducts,
      expiredProducts,
      lowStockProducts,
      totalStockValue: totalStockValue[0]?.totalValue || 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;