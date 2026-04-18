
// routes/analytics.js
const express = require('express');
const router = express.Router();
const axios = require('axios');
const farmerAuth = require('../middleware/auth');

const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:3003';

// Get sales analytics
router.get('/sales', farmerAuth, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    
    // This would typically query order data
    // For now, return mock data structure
    res.json({
      period,
      salesData: [
        { date: '2025-01-01', orders: 5, revenue: 5000 },
        { date: '2025-01-02', orders: 3, revenue: 3200 }
      ],
      topProducts: [],
      categoryBreakdown: []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get product performance
router.get('/products', farmerAuth, async (req, res) => {
  try {
    const response = await axios.get(
      `${PRODUCT_SERVICE_URL}/api/inventory/summary`,
      {
        headers: { Authorization: req.headers.authorization }
      }
    );
    
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

