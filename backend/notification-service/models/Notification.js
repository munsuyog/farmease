// models/Notification.js
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  notificationId: { type: String, unique: true, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  userRole: { type: String, enum: ['consumer', 'farmer'], required: true },
  type: {
    type: String,
    enum: ['order_placed', 'order_confirmed', 'order_shipped', 'order_delivered', 
           'payment_success', 'payment_failed', 'product_expiring', 'low_stock', 
           'new_review', 'payout_completed', 'system_update'],
    required: true
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  metadata: {
    orderId: String,
    productId: String,
    amount: Number,
    link: String,
    additionalInfo: mongoose.Schema.Types.Mixed
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  channels: {
    email: { sent: Boolean, sentAt: Date, status: String },
    sms: { sent: Boolean, sentAt: Date, status: String },
    push: { sent: Boolean, sentAt: Date, status: String },
    inApp: { sent: Boolean, sentAt: Date, status: String }
  },
  isRead: { type: Boolean, default: false },
  readAt: Date,
  scheduledFor: Date,
  expiresAt: Date
}, { timestamps: true });

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ type: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

notificationSchema.pre('save', async function(next) {
  if (!this.notificationId) {
    this.notificationId = `NOTIF-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }
  next();
});

module.exports = mongoose.model('Notification', notificationSchema);

