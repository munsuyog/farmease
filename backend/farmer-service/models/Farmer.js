// models/Farmer.js
const mongoose = require('mongoose');

const farmerSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  phone: {
    type: String,
  },
  farmDetails: {
    farmName: String,
    farmSize: Number, // in acres
    farmType: {
      type: String,
      enum: ['organic', 'conventional', 'mixed']
    },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: { type: String, default: 'India' }
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    accountHolderName: String,
    bankName: String,
    isVerified: { type: Boolean, default: false }
  },
  documents: [{
    type: {
      type: String,
      enum: ['aadhar', 'pan', 'land_ownership', 'organic_certificate', 'other']
    },
    documentUrl: String,
    documentNumber: String,
    isVerified: { type: Boolean, default: false },
    uploadedAt: { type: Date, default: Date.now }
  }],
  preferences: {
    language: { type: String, default: 'en' },
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
      push: { type: Boolean, default: true }
    }
  },
  statistics: {
    totalProducts: { type: Number, default: 0 },
    activeProducts: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
    completedOrders: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 }
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  verifiedAt: Date,
  lastLoginAt: Date
}, { timestamps: true });

farmerSchema.index({ 'farmDetails.address.city': 1 });
farmerSchema.index({ 'farmDetails.address.state': 1 });

module.exports = mongoose.model('Farmer', farmerSchema);