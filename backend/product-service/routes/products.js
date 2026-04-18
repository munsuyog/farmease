// routes/products.js - Updated to support farmerId query parameter
const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const InventoryLog = require('../models/InventoryLog');
const authMiddleware = require('../middleware/auth');
const axios = require('axios');

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://auth-service:3000';

// Middleware to verify farmer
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

// Browse/search products (public)
router.get('/', async (req, res) => {
  try {
    const {
      farmerId, // NEW: Filter by farmer ID
      category,
      location,
      urgent,
      minPrice,
      maxPrice,
      search,
      organic,
      featured,
      sortBy = 'createdAt',
      order = 'desc',
      limit = 20,
      page = 1
    } = req.query;
    
    const query = { isActive: true, isExpired: false, stock: { $gt: 0 } };
    
    // Filters
    if (farmerId) query.farmerId = farmerId; // NEW: Filter by farmer
    if (category) query.category = category;
    if (location) query['farmerLocation.city'] = new RegExp(location, 'i');
    if (urgent === 'true') query.isUrgent = true;
    if (organic === 'true') query.isOrganic = true;
    if (featured === 'true') query.isFeatured = true;
    
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }
    
    // Text search
    if (search) {
      query.$text = { $search: search };
    }
    
    // Sort options
    const sortOptions = {};
    if (sortBy === 'price') {
      sortOptions.price = order === 'asc' ? 1 : -1;
    } else if (sortBy === 'expiry') {
      sortOptions.expiryDate = 1;
    } else if (sortBy === 'popularity') {
      sortOptions.orders = -1;
    } else if (sortBy === 'rating') {
      sortOptions['rating.average'] = -1;
    } else {
      sortOptions[sortBy] = order === 'asc' ? 1 : -1;
    }
    
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort(sortOptions)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Product.countDocuments(query);
    
    res.json({
      products,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message });
  }
});

// Get urgent/expiring products
router.get('/urgent', async (req, res) => {
  try {
    const { limit = 20, farmerId } = req.query;
    
    const query = {
      isActive: true,
      isUrgent: true,
      isExpired: false,
      stock: { $gt: 0 }
    };

    if (farmerId) query.farmerId = farmerId;
    
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort({ expiryDate: 1 })
      .limit(parseInt(limit));
    
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get featured products
router.get('/featured', async (req, res) => {
  try {
    const { limit = 20, farmerId } = req.query;
    
    const query = {
      isActive: true,
      isFeatured: true,
      isExpired: false,
      stock: { $gt: 0 }
    };

    if (farmerId) query.farmerId = farmerId;
    
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort({ 'rating.average': -1, createdAt: -1 })
      .limit(parseInt(limit));
    
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get product by ID
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug description');
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Increment views
    product.views += 1;
    await product.save();
    
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create product (farmer only)
router.post('/', farmerAuth, async (req, res) => {
  try {
    const {
      name,
      description,
      category,
      images,
      price,
      unit,
      stock,
      minOrderQuantity,
      maxOrderQuantity,
      harvestDate,
      shelfLifeDays,
      farmerLocation,
      isOrganic,
      certifications,
      nutritionalInfo,
      tags
    } = req.body;
    
    const product = await Product.create({
      name,
      description,
      category,
      farmerId: req.user.id,
      farmerName: req.user.name,
      farmerLocation,
      images,
      price,
      unit,
      stock,
      minOrderQuantity,
      maxOrderQuantity,
      harvestDate,
      shelfLifeDays,
      isOrganic,
      certifications,
      nutritionalInfo,
      tags
    });
    
    // Log inventory addition
    await InventoryLog.create({
      productId: product._id,
      farmerId: req.user.id,
      action: 'add',
      quantityChange: stock,
      previousStock: 0,
      newStock: stock,
      reason: 'Initial product creation',
      performedBy: {
        userId: req.user.id,
        role: 'farmer'
      }
    });
    
    res.status(201).json(product);
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message });
  }
});

// Update product (farmer only)
router.put('/:id', farmerAuth, async (req, res) => {
  try {
    const product = await Product.findOne({ 
      _id: req.params.id, 
      farmerId: req.user.id 
    });
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found or unauthorized' });
    }
    
    const {
      name,
      description,
      category,
      images,
      price,
      unit,
      minOrderQuantity,
      maxOrderQuantity,
      isOrganic,
      certifications,
      nutritionalInfo,
      tags,
      isActive
    } = req.body;
    
    // Update fields
    if (name) product.name = name;
    if (description) product.description = description;
    if (category) product.category = category;
    if (images) product.images = images;
    if (price) {
      product.originalPrice = price;
      product.price = price;
    }
    if (unit) product.unit = unit;
    if (minOrderQuantity) product.minOrderQuantity = minOrderQuantity;
    if (maxOrderQuantity) product.maxOrderQuantity = maxOrderQuantity;
    if (typeof isOrganic !== 'undefined') product.isOrganic = isOrganic;
    if (certifications) product.certifications = certifications;
    if (nutritionalInfo) product.nutritionalInfo = nutritionalInfo;
    if (tags) product.tags = tags;
    if (typeof isActive !== 'undefined') product.isActive = isActive;
    
    await product.save();
    
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete product (farmer only)
router.delete('/:id', farmerAuth, async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({ 
      _id: req.params.id, 
      farmerId: req.user.id 
    });
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found or unauthorized' });
    }
    
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get farmer's products
router.get('/farmer/my-products', farmerAuth, async (req, res) => {
  try {
    const { status, limit = 20, page = 1 } = req.query;
    
    const query = { farmerId: req.user.id };
    
    if (status === 'active') query.isActive = true;
    if (status === 'inactive') query.isActive = false;
    if (status === 'urgent') query.isUrgent = true;
    if (status === 'expired') query.isExpired = true;
    
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Product.countDocuments(query);
    
    res.json({
      products,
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

// Update stock (farmer only)
router.patch('/:id/stock', farmerAuth, async (req, res) => {
  try {
    const { quantity, action = 'add' } = req.body;
    
    const product = await Product.findOne({ 
      _id: req.params.id, 
      farmerId: req.user.id 
    });
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found or unauthorized' });
    }
    
    const previousStock = product.stock;
    let newStock;
    let quantityChange;
    
    if (action === 'add') {
      newStock = previousStock + quantity;
      quantityChange = quantity;
    } else if (action === 'reduce') {
      newStock = Math.max(0, previousStock - quantity);
      quantityChange = -quantity;
    } else {
      newStock = quantity;
      quantityChange = quantity - previousStock;
    }
    
    product.stock = newStock;
    await product.save();
    
    // Log inventory change
    await InventoryLog.create({
      productId: product._id,
      farmerId: req.user.id,
      action: action,
      quantityChange,
      previousStock,
      newStock,
      reason: req.body.reason || 'Manual stock update',
      performedBy: {
        userId: req.user.id,
        role: 'farmer'
      }
    });
    
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;