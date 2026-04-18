// routes/products.js
const express = require('express');
const router = express.Router();
const axios = require('axios');


const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:3003';

// Browse and filter products
router.get('/', async (req, res) => {
  try {
    const { category, location, urgent, minPrice, maxPrice, search } = req.query;
    
    const response = await axios.get(`${PRODUCT_SERVICE_URL}/api/products`, {
      params: { category, location, urgent, minPrice, maxPrice, search }
    });
    
    res.json(response.data);
  } catch (error) {
    console.error(error)

    res.status(error.response?.status || 500).json({ 
      error: error.response?.data || 'Failed to fetch products' 
    });
  }
});

// Get product details
router.get('/:id', async (req, res) => {
  try {
    const response = await axios.get(`${PRODUCT_SERVICE_URL}/api/products/${req.params.id}`);
    res.json(response.data);
  } catch (error) {
    console.error(error)
    res.status(error.response?.status || 500).json({ 
      error: error.response?.data || 'Failed to fetch product details' 
    });
  }
});

module.exports = router;
