// routes/consumer.js
const express = require('express');
const router = express.Router();

const Consumer = require('../models/Consumer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authMiddleware = require('../middleware/auth');


// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    
    const existingConsumer = await Consumer.findOne({ email });
    if (existingConsumer) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const consumer = await Consumer.create({
      name,
      email,
      phone,
      password: hashedPassword
    });
    
    const token = jwt.sign(
      { id: consumer._id, email: consumer.email, role: 'consumer' },
      process.env.JWT_SECRET || 'farmease_secret',
      { expiresIn: '7d' }
    );
    
    res.status(201).json({
      message: 'Registration successful',
      token,
      consumer: {
        id: consumer._id,
        name: consumer.name,
        email: consumer.email,
        phone: consumer.phone
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const consumer = await Consumer.findOne({ email }).select('+password');
    if (!consumer) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const isMatch = await bcrypt.compare(password, consumer.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
      { id: consumer._id, email: consumer.email, role: 'consumer' },
      process.env.JWT_SECRET || 'farmease_secret',
      { expiresIn: '7d' }
    );
    
    res.json({
      message: 'Login successful',
      token,
      consumer: {
        id: consumer._id,
        name: consumer.name,
        email: consumer.email,
        phone: consumer.phone
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get profile
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const consumer = await Consumer.findById(req.user.id);
    res.json(consumer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    
    const consumer = await Consumer.findByIdAndUpdate(
      req.user.id,
      { name, phone, address },
      { new: true, runValidators: true }
    );
    
    res.json(consumer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;