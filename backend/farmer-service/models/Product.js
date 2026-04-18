// models/Product.js
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  productId: {
    type: String,
    unique: true,
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true
  },
  farmerName: {
    type: String,
    required: true
  },
  farmerLocation: {
    city: String,
    state: String,
    pincode: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  images: [{
    url: String,
    isPrimary: { type: Boolean, default: false }
  }],
  price: {
    type: Number,
    required: true,
    min: 0
  },
  originalPrice: {
    type: Number
  },
  discountPercent: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  unit: {
    type: String,
    required: true,
    enum: ['kg', 'g', 'l', 'ml', 'piece', 'dozen', 'bunch']
  },
  stock: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  minOrderQuantity: {
    type: Number,
    default: 1,
    min: 1
  },
  maxOrderQuantity: {
    type: Number
  },
  harvestDate: {
    type: Date,
    required: true
  },
  expiryDate: {
    type: Date,
    index: true
  },
  shelfLifeDays: {
    type: Number,
    required: true
  },
  isUrgent: {
    type: Boolean,
    default: false,
    index: true
  },
  isExpired: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isOrganic: {
    type: Boolean,
    default: false
  },
  certifications: [{
    name: String,
    issuedBy: String,
    certificateUrl: String
  }],
  nutritionalInfo: {
    calories: Number,
    protein: Number,
    carbs: Number,
    fat: Number,
    fiber: Number
  },
  tags: [String],
  views: {
    type: Number,
    default: 0
  },
  orders: {
    type: Number,
    default: 0
  },
  rating: {
    average: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0 }
  }
}, { timestamps: true });

// Indexes for performance
productSchema.index({ farmerId: 1, isActive: 1 });
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ isUrgent: 1, isActive: 1 });
productSchema.index({ 'farmerLocation.city': 1, isActive: 1 });
productSchema.index({ name: 'text', description: 'text', tags: 'text' });

// Calculate days until expiry
productSchema.virtual('daysUntilExpiry').get(function() {
  const now = new Date();
  const diffTime = this.expiryDate - now;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});

// Auto-generate productId before save
productSchema.pre('save', async function(next) {
  if (!this.productId) {
    this.productId = `PRD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }
  
  // Calculate expiry date if not set
  if (!this.expiryDate && this.harvestDate && this.shelfLifeDays) {
    this.expiryDate = new Date(this.harvestDate.getTime() + this.shelfLifeDays * 24 * 60 * 60 * 1000);
  }
  
  // Set original price if not set
  if (!this.originalPrice) {
    this.originalPrice = this.price;
  }
  
  // Apply discount if urgent
  if (this.isUrgent && this.discountPercent > 0) {
    this.price = this.originalPrice * (1 - this.discountPercent / 100);
  }
  
  next();
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);
