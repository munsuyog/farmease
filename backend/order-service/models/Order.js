// models/Order.js
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  consumerId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  consumerName: String,
  consumerEmail: String,
  consumerPhone: String,
  items: [{
    productId: mongoose.Schema.Types.ObjectId,
    productName: String,
    farmerId: mongoose.Schema.Types.ObjectId,
    farmerName: String,
    quantity: Number,
    pricePerUnit: Number,
    totalPrice: Number
  }],
  orderSummary: {
    subtotal: Number,
    deliveryCharges: Number,
    tax: Number,
    discount: Number,
    totalAmount: Number
  },
  shippingAddress: {
    name: String,
    phone: String,
    street: String,
    city: String,
    state: String,
    pincode: String,
    landmark: String
  },
  paymentDetails: {
    method: { type: String, enum: ['stripe', 'cod', 'upi'] },
    transactionId: String,
    stripePaymentIntentId: String,
    status: { type: String, enum: ['pending', 'completed', 'failed', 'refunded'], default: 'pending' },
    paidAt: Date
  },
  orderStatus: {
    type: String,
    enum: ['placed', 'confirmed', 'preparing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned'],
    default: 'placed'
  },
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    note: String,
    updatedBy: String
  }],
  delivery: {
    partnerId: String,
    partnerName: String,
    trackingId: String,
    estimatedDelivery: Date,
    actualDelivery: Date,
    deliveryPersonName: String,
    deliveryPersonPhone: String
  },
  notes: String,
  cancellationReason: String,
  cancelledBy: String,
  cancelledAt: Date
}, { timestamps: true });

orderSchema.index({ orderId: 1 });
orderSchema.index({ consumerId: 1, orderStatus: 1 });
orderSchema.index({ 'items.farmerId': 1 });

orderSchema.pre('save', async function(next) {
  if (!this.orderId) {
    this.orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);

