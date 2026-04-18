// models/InventoryLog.js
const mongoose = require('mongoose');

const inventoryLogSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
    index: true
  },
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  action: {
    type: String,
    enum: ['add', 'reduce', 'update', 'expired', 'sold'],
    required: true
  },
  quantityChange: {
    type: Number,
    required: true
  },
  previousStock: {
    type: Number,
    required: true
  },
  newStock: {
    type: Number,
    required: true
  },
  reason: String,
  orderId: String,
  performedBy: {
    userId: mongoose.Schema.Types.ObjectId,
    role: String
  }
}, { timestamps: true });

inventoryLogSchema.index({ productId: 1, createdAt: -1 });

module.exports = mongoose.model('InventoryLog', inventoryLogSchema);