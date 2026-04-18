// models/Earnings.js

const mongoose = require('mongoose');

const earningsSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true
  },
  orderId: {
    type: String,
    required: true
  },
  orderDate: {
    type: Date,
    required: true
  },
  products: [{
    productId: mongoose.Schema.Types.ObjectId,
    productName: String,
    quantity: Number,
    pricePerUnit: Number,
    totalAmount: Number
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  platformFee: {
    type: Number,
    default: 0
  },
  netEarnings: {
    type: Number,
    required: true
  },
  payoutStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  payoutDate: Date,
  payoutReference: String,
  taxDeducted: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

earningsSchema.index({ farmerId: 1, orderDate: -1 });
earningsSchema.index({ payoutStatus: 1 });

module.exports = mongoose.model('Earnings', earningsSchema);
