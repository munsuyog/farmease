
// models/Cart.js
const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema({
  consumerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Consumer',
    required: true
  },
  items: [{
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    productName: String,
    farmerId: mongoose.Schema.Types.ObjectId,
    farmerName: String,
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    pricePerUnit: {
      type: Number,
      required: true
    },
    imageUrl: String,
    isUrgent: Boolean,
    expiryDate: Date
  }],
  totalAmount: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

cartSchema.methods.calculateTotal = function() {
  this.totalAmount = this.items.reduce((sum, item) => {
    return sum + (item.quantity * item.pricePerUnit);
  }, 0);
  return this.totalAmount;
};

module.exports = mongoose.model('Cart', cartSchema);
