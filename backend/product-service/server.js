const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cron = require('node-cron');
require('dotenv').config();

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/farmease_products', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB Connected - Product Service'))
.catch(err => console.error('❌ MongoDB Connection Error:', err));

// Import Routes
const productRoutes = require('./routes/products');
const categoryRoutes = require('./routes/categories');
const inventoryRoutes = require('./routes/inventory');

// API Routes
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/inventory', inventoryRoutes);

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    service: 'Product Service',
    timestamp: new Date().toISOString()
  });
});

// Cron job to check expiring products and update urgency flags
cron.schedule('0 * * * *', async () => {
  // Runs every hour
  console.log('Running expiry check...');
  const Product = require('./models/Product');
  
  try {
    const now = new Date();
    const urgentThreshold = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours
    
    // Mark products as urgent if expiry within 24 hours
    await Product.updateMany(
      {
        expiryDate: { $lte: urgentThreshold, $gt: now },
        isUrgent: false,
        stock: { $gt: 0 }
      },
      {
        isUrgent: true,
        discountPercent: 20 // Apply 20% discount
      }
    );
    
    // Mark products as expired
    await Product.updateMany(
      {
        expiryDate: { $lte: now },
        isExpired: false
      },
      {
        isExpired: true,
        isActive: false
      }
    );
    
    console.log('✅ Expiry check completed');
  } catch (error) {
    console.error('❌ Expiry check error:', error);
  }
});

// Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal Server Error',
      status: err.status || 500
    }
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
  console.log(`📦 Product Service running on port ${PORT}`);
});