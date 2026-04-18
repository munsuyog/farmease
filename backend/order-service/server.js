// server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/farmease_orders', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB Connected - Order Service'))
.catch(err => console.error('❌ MongoDB Connection Error:', err));

const orderRoutes = require('./routes/orders');
app.use('/api/orders', orderRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    service: 'Order Service',
    timestamp: new Date().toISOString()
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: { message: err.message || 'Internal Server Error', status: err.status || 500 }
  });
});

const PORT = process.env.PORT || 3005;
app.listen(PORT, () => {
  console.log(`📋 Order Service running on port ${PORT}`);
});