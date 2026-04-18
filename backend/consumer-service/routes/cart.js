
// routes/cart.js

const express = require('express');
const router = express.Router();

const Cart = require('../models/Cart');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// Get cart
router.get('/', async (req, res) => {
  try {
    let cart = await Cart.findOne({ consumerId: req.user.id });
    
    if (!cart) {
      cart = await Cart.create({ consumerId: req.user.id, items: [] });
    }
    
    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add to cart
router.post('/add', async (req, res) => {
  try {
    const { productId, productName, farmerId, farmerName, quantity, pricePerUnit, imageUrl, isUrgent, expiryDate } = req.body;
    
    let cart = await Cart.findOne({ consumerId: req.user.id });
    
    if (!cart) {
      cart = new Cart({ consumerId: req.user.id, items: [] });
    }
    
    const existingItem = cart.items.find(item => item.productId.toString() === productId);
    
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({
        productId,
        productName,
        farmerId,
        farmerName,
        quantity,
        pricePerUnit,
        imageUrl,
        isUrgent,
        expiryDate
      });
    }
    
    cart.calculateTotal();
    await cart.save();
    
    res.status(201).json(cart);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update cart item
router.put('/update/:itemId', async (req, res) => {
  try {
    const { quantity } = req.body;
    const cart = await Cart.findOne({ consumerId: req.user.id });
    
    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }
    
    const item = cart.items.id(req.params.itemId);
    if (!item) {
      return res.status(404).json({ error: 'Item not found in cart' });
    }
    
    item.quantity = quantity;
    cart.calculateTotal();
    await cart.save();
    
    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Remove from cart
router.delete('/remove/:itemId', async (req, res) => {
  try {
    const cart = await Cart.findOne({ consumerId: req.user.id });
    
    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }
    
    cart.items = cart.items.filter(item => item._id.toString() !== req.params.itemId);
    cart.calculateTotal();
    await cart.save();
    
    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Clear cart
router.delete('/clear', async (req, res) => {
  try {
    const cart = await Cart.findOne({ consumerId: req.user.id });
    
    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }
    
    cart.items = [];
    cart.totalAmount = 0;
    await cart.save();
    
    res.json({ message: 'Cart cleared', cart });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
