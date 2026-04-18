// seed.js - Complete seed script for Indian agricultural products and farmers
const mongoose = require('mongoose');
require('dotenv').config();

// MongoDB Connections
const MONGODB_URI_PRODUCTS = process.env.MONGODB_URI || 'mongodb://localhost:27017/farmease_products';
const MONGODB_URI_FARMERS = process.env.MONGODB_URI_FARMERS || 'mongodb://localhost:27017/farmease_farmers';

const productConnection = mongoose.createConnection(MONGODB_URI_PRODUCTS, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const farmerConnection = mongoose.createConnection(MONGODB_URI_FARMERS, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

productConnection.on('connected', () => console.log('✅ Connected to Product Database'));
farmerConnection.on('connected', () => console.log('✅ Connected to Farmer Database'));

productConnection.on('error', (err) => {
  console.error('❌ Product DB Error:', err);
  process.exit(1);
});

farmerConnection.on('error', (err) => {
  console.error('❌ Farmer DB Error:', err);
  process.exit(1);
});

// ==================== SCHEMAS ====================

// Category Schema
const categorySchema = new mongoose.Schema({
  name: String,
  slug: String,
  description: String,
  image: String,
  parentCategory: mongoose.Schema.Types.ObjectId,
  isActive: { type: Boolean, default: true },
  displayOrder: { type: Number, default: 0 }
}, { timestamps: true });

// Product Schema
const productSchema = new mongoose.Schema({
  productId: String,
  name: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  farmerId: { type: mongoose.Schema.Types.ObjectId, required: true },
  farmerName: { type: String, required: true },
  farmerLocation: {
    city: String,
    state: String,
    pincode: String,
    coordinates: { latitude: Number, longitude: Number }
  },
  images: [{ url: String, isPrimary: { type: Boolean, default: false } }],
  price: { type: Number, required: true, min: 0 },
  originalPrice: Number,
  discountPercent: { type: Number, default: 0, min: 0, max: 100 },
  unit: { type: String, required: true, enum: ['kg', 'g', 'l', 'ml', 'piece', 'dozen', 'bunch'] },
  stock: { type: Number, required: true, min: 0, default: 0 },
  minOrderQuantity: { type: Number, default: 1, min: 1 },
  maxOrderQuantity: Number,
  harvestDate: { type: Date, required: true },
  expiryDate: { type: Date },
  shelfLifeDays: { type: Number, required: true },
  isUrgent: { type: Boolean, default: false },
  isExpired: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  isOrganic: { type: Boolean, default: false },
  certifications: [{ name: String, issuedBy: String, certificateUrl: String }],
  nutritionalInfo: {
    calories: Number,
    protein: Number,
    carbs: Number,
    fat: Number,
    fiber: Number
  },
  tags: [String],
  views: { type: Number, default: 0 },
  orders: { type: Number, default: 0 },
  rating: {
    average: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0 }
  }
}, { timestamps: true });

// Farmer Schema
const farmerSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    unique: true,
    index: true
  },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  farmDetails: {
    farmName: String,
    farmSize: Number,
    farmType: { type: String, enum: ['organic', 'conventional', 'mixed'] },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: { type: String, default: 'India' }
    },
    coordinates: { latitude: Number, longitude: Number }
  },
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    accountHolderName: String,
    bankName: String,
    isVerified: { type: Boolean, default: false }
  },
  documents: [{
    type: { type: String, enum: ['aadhar', 'pan', 'land_ownership', 'organic_certificate', 'other'] },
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
  isVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  verifiedAt: Date,
  lastLoginAt: Date
}, { timestamps: true });

farmerSchema.index({ 'farmDetails.address.city': 1 });
farmerSchema.index({ 'farmDetails.address.state': 1 });

// Models
const Category = productConnection.model('Category', categorySchema);
const Product = productConnection.model('Product', productSchema);
const Farmer = farmerConnection.model('Farmer', farmerSchema);

// ==================== DATA ====================

// Categories
const categories = [
  { name: 'Vegetables', slug: 'vegetables', description: 'Fresh farm vegetables', displayOrder: 1 },
  { name: 'Fruits', slug: 'fruits', description: 'Seasonal fresh fruits', displayOrder: 2 },
  { name: 'Grains & Cereals', slug: 'grains-cereals', description: 'Wholesome grains', displayOrder: 3 },
  { name: 'Pulses & Legumes', slug: 'pulses-legumes', description: 'Protein-rich pulses', displayOrder: 4 },
  { name: 'Spices & Herbs', slug: 'spices-herbs', description: 'Aromatic spices', displayOrder: 5 },
  { name: 'Leafy Greens', slug: 'leafy-greens', description: 'Nutritious greens', displayOrder: 6 },
  { name: 'Root Vegetables', slug: 'root-vegetables', description: 'Fresh roots', displayOrder: 7 }
];

// Indian Cities
const indianCities = [
  { city: 'Mumbai', state: 'Maharashtra', pincode: '400001', coordinates: { latitude: 19.0760, longitude: 72.8777 } },
  { city: 'Pune', state: 'Maharashtra', pincode: '411001', coordinates: { latitude: 18.5204, longitude: 73.8567 } },
  { city: 'Nashik', state: 'Maharashtra', pincode: '422001', coordinates: { latitude: 19.9975, longitude: 73.7898 } },
  { city: 'Bangalore', state: 'Karnataka', pincode: '560001', coordinates: { latitude: 12.9716, longitude: 77.5946 } },
  { city: 'Mysore', state: 'Karnataka', pincode: '570001', coordinates: { latitude: 12.2958, longitude: 76.6394 } },
  { city: 'Delhi', state: 'Delhi', pincode: '110001', coordinates: { latitude: 28.7041, longitude: 77.1025 } },
  { city: 'Jaipur', state: 'Rajasthan', pincode: '302001', coordinates: { latitude: 26.9124, longitude: 75.7873 } },
  { city: 'Ahmedabad', state: 'Gujarat', pincode: '380001', coordinates: { latitude: 23.0225, longitude: 72.5714 } },
  { city: 'Surat', state: 'Gujarat', pincode: '395001', coordinates: { latitude: 21.1702, longitude: 72.8311 } },
  { city: 'Lucknow', state: 'Uttar Pradesh', pincode: '226001', coordinates: { latitude: 26.8467, longitude: 80.9462 } }
];

// Farmer Profiles
const farmerProfiles = [
  { name: 'Ramesh Kumar Patel', email: 'ramesh.patel@farmease.in', phone: '9876543210', farmName: 'Green Valley Farms', farmSize: 15, farmType: 'organic', specialization: ['vegetables', 'leafy-greens'] },
  { name: 'Suresh Deshmukh', email: 'suresh.deshmukh@farmease.in', phone: '9876543211', farmName: 'Sunrise Organic Farm', farmSize: 20, farmType: 'organic', specialization: ['fruits', 'vegetables'] },
  { name: 'Ganesh Sharma', email: 'ganesh.sharma@farmease.in', phone: '9876543212', farmName: 'Krishna Agriculture', farmSize: 25, farmType: 'conventional', specialization: ['grains-cereals', 'pulses-legumes'] },
  { name: 'Mahesh Jadhav', email: 'mahesh.jadhav@farmease.in', phone: '9876543213', farmName: 'Golden Harvest Farms', farmSize: 12, farmType: 'mixed', specialization: ['vegetables', 'root-vegetables'] },
  { name: 'Rajesh Singh Rathore', email: 'rajesh.rathore@farmease.in', phone: '9876543214', farmName: 'Royal Farms Rajasthan', farmSize: 30, farmType: 'conventional', specialization: ['grains-cereals', 'spices-herbs'] },
  { name: 'Prakash Rao', email: 'prakash.rao@farmease.in', phone: '9876543215', farmName: 'South India Organics', farmSize: 18, farmType: 'organic', specialization: ['fruits', 'spices-herbs'] },
  { name: 'Dinesh Joshi', email: 'dinesh.joshi@farmease.in', phone: '9876543216', farmName: 'Himalayan Fresh Farms', farmSize: 10, farmType: 'organic', specialization: ['fruits', 'vegetables'] },
  { name: 'Ashok Verma', email: 'ashok.verma@farmease.in', phone: '9876543217', farmName: 'UP Agriculture Co.', farmSize: 22, farmType: 'conventional', specialization: ['vegetables', 'pulses-legumes'] },
  { name: 'Vijay Reddy', email: 'vijay.reddy@farmease.in', phone: '9876543218', farmName: 'Deccan Plateau Farms', farmSize: 28, farmType: 'mixed', specialization: ['grains-cereals', 'pulses-legumes'] },
  { name: 'Anil Gupta', email: 'anil.gupta@farmease.in', phone: '9876543219', farmName: 'Gujarat Green Fields', farmSize: 16, farmType: 'organic', specialization: ['vegetables', 'fruits'] },
  { name: 'Sanjay Yadav', email: 'sanjay.yadav@farmease.in', phone: '9876543220', farmName: 'North India Agro', farmSize: 20, farmType: 'conventional', specialization: ['grains-cereals', 'vegetables'] },
  { name: 'Deepak Patel', email: 'deepak.patel@farmease.in', phone: '9876543221', farmName: 'Organic Roots Farm', farmSize: 14, farmType: 'organic', specialization: ['root-vegetables', 'leafy-greens'] },
  { name: 'Rahul Mehta', email: 'rahul.mehta@farmease.in', phone: '9876543222', farmName: 'Fresh Valley Produce', farmSize: 19, farmType: 'mixed', specialization: ['vegetables', 'fruits'] },
  { name: 'Amit Shah', email: 'amit.shah@farmease.in', phone: '9876543223', farmName: 'Western Farms', farmSize: 24, farmType: 'conventional', specialization: ['grains-cereals', 'spices-herbs'] },
  { name: 'Vivek Nair', email: 'vivek.nair@farmease.in', phone: '9876543224', farmName: 'Kerala Spice Garden', farmSize: 11, farmType: 'organic', specialization: ['spices-herbs', 'fruits'] }
];

// Product Images (Unsplash)
const productImages = {
  'Tomato': 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=800',
  'Onion': 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=800',
  'Potato': 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=800',
  'Capsicum (Bell Pepper)': 'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=800',
  'Cauliflower (Phool Gobi)': 'https://images.unsplash.com/photo-1568584711003-63c45f2957b0?w=800',
  'Cabbage (Patta Gobi)': 'https://images.unsplash.com/photo-1594282486552-05b4d80fbb9f?w=800',
  'Brinjal (Eggplant)': 'https://images.unsplash.com/photo-1659261200833-ec8761558af7?w=800',
  'Bhindi (Okra/Lady Finger)': 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=800',
  'Green Chilli': 'https://images.unsplash.com/photo-1583852421795-0e9a4ddb2d9f?w=800',
  'Cucumber (Kheera)': 'https://images.unsplash.com/photo-1604977042946-1eecc30f269e?w=800',
  'Spinach (Palak)': 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=800',
  'Coriander (Dhania)': 'https://images.unsplash.com/photo-1598030256896-faed1e76b085?w=800',
  'Mint (Pudina)': 'https://images.unsplash.com/photo-1628556270448-4d4e4148e1b1?w=800',
  'Methi (Fenugreek Leaves)': 'https://images.unsplash.com/photo-1598030256896-faed1e76b085?w=800',
  'Carrot (Gajar)': 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=800',
  'Radish (Mooli)': 'https://images.unsplash.com/photo-1586184820385-a52d28ea3c50?w=800',
  'Beetroot (Chukandar)': 'https://images.unsplash.com/photo-1590331819779-8b0e0c2a3e5e?w=800',
  'Ginger (Adrak)': 'https://images.unsplash.com/photo-1599639957043-f3aa5c986398?w=800',
  'Garlic (Lehsun)': 'https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800',
  'Mango (Aam)': 'https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?w=800',
  'Banana (Kela)': 'https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=800',
  'Apple (Seb)': 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=800',
  'Papaya (Papita)': 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?w=800',
  'Pomegranate (Anar)': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=800',
  'Grapes (Angoor)': 'https://images.unsplash.com/photo-1599819177477-0d0c1e0a2916?w=800',
  'Orange (Santra)': 'https://images.unsplash.com/photo-1580052614034-c55d20bfee3b?w=800',
  'Rice (Chawal)': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800',
  'Wheat (Gehun)': 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800',
  'Moong Dal (Green Gram)': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=800',
  'Toor Dal (Pigeon Pea)': 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=800',
  'Chana (Chickpeas)': 'https://images.unsplash.com/photo-1610868620778-3d4b9e5d4e38?w=800',
  'Turmeric (Haldi)': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=800',
  'Red Chilli Powder': 'https://images.unsplash.com/photo-1599639957043-f3aa5c986398?w=800',
  'Cumin Seeds (Jeera)': 'https://images.unsplash.com/photo-1596040033229-a0b13c0f7e5a?w=800'
};

// Indian Banks
const indianBanks = [
  'State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Punjab National Bank',
  'Axis Bank', 'Bank of Baroda', 'Canara Bank', 'Union Bank of India',
  'Bank of India', 'Indian Bank', 'Kotak Mahindra Bank', 'Yes Bank'
];

// Product Templates
const productTemplates = [
  // Vegetables
  { name: 'Tomato', category: 'vegetables', description: 'Fresh red juicy tomatoes, perfect for curries and salads', unit: 'kg', basePrice: 40, shelfLifeDays: 7, tags: ['vegetable', 'fresh', 'salad', 'cooking'], nutritionalInfo: { calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, fiber: 1.2 } },
  { name: 'Onion', category: 'vegetables', description: 'Premium quality onions, essential for Indian cooking', unit: 'kg', basePrice: 30, shelfLifeDays: 30, tags: ['vegetable', 'cooking', 'essential'], nutritionalInfo: { calories: 40, protein: 1.1, carbs: 9.3, fat: 0.1, fiber: 1.7 } },
  { name: 'Potato', category: 'vegetables', description: 'Fresh potatoes from local farms', unit: 'kg', basePrice: 25, shelfLifeDays: 45, tags: ['vegetable', 'staple', 'versatile'], nutritionalInfo: { calories: 77, protein: 2, carbs: 17, fat: 0.1, fiber: 2.2 } },
  { name: 'Capsicum (Bell Pepper)', category: 'vegetables', description: 'Colorful bell peppers, rich in vitamins', unit: 'kg', basePrice: 60, shelfLifeDays: 10, tags: ['vegetable', 'colorful', 'vitamin-rich'], nutritionalInfo: { calories: 31, protein: 1, carbs: 6, fat: 0.3, fiber: 2.1 } },
  { name: 'Cauliflower (Phool Gobi)', category: 'vegetables', description: 'Fresh white cauliflower heads', unit: 'piece', basePrice: 35, shelfLifeDays: 7, tags: ['vegetable', 'nutritious', 'winter'], nutritionalInfo: { calories: 25, protein: 1.9, carbs: 5, fat: 0.3, fiber: 2 } },
  { name: 'Cabbage (Patta Gobi)', category: 'vegetables', description: 'Crispy fresh cabbage', unit: 'piece', basePrice: 30, shelfLifeDays: 14, tags: ['vegetable', 'crunchy', 'salad'], nutritionalInfo: { calories: 25, protein: 1.3, carbs: 5.8, fat: 0.1, fiber: 2.5 } },
  { name: 'Brinjal (Eggplant)', category: 'vegetables', description: 'Purple fresh brinjals', unit: 'kg', basePrice: 35, shelfLifeDays: 7, tags: ['vegetable', 'curry', 'bhartha'], nutritionalInfo: { calories: 25, protein: 1, carbs: 6, fat: 0.2, fiber: 3 } },
  { name: 'Bhindi (Okra/Lady Finger)', category: 'vegetables', description: 'Tender fresh okra', unit: 'kg', basePrice: 45, shelfLifeDays: 5, tags: ['vegetable', 'green', 'nutritious'], nutritionalInfo: { calories: 33, protein: 1.9, carbs: 7, fat: 0.2, fiber: 3.2 } },
  { name: 'Green Chilli', category: 'vegetables', description: 'Spicy green chillies', unit: 'kg', basePrice: 80, shelfLifeDays: 10, tags: ['spice', 'hot', 'cooking'], nutritionalInfo: { calories: 40, protein: 1.9, carbs: 9, fat: 0.4, fiber: 1.5 } },
  { name: 'Cucumber (Kheera)', category: 'vegetables', description: 'Fresh crunchy cucumbers', unit: 'kg', basePrice: 30, shelfLifeDays: 7, tags: ['vegetable', 'salad', 'refreshing'], nutritionalInfo: { calories: 15, protein: 0.7, carbs: 3.6, fat: 0.1, fiber: 0.5 } },
  
  // Leafy Greens
  { name: 'Spinach (Palak)', category: 'leafy-greens', description: 'Fresh green spinach leaves, rich in iron', unit: 'bunch', basePrice: 20, shelfLifeDays: 3, tags: ['greens', 'iron-rich', 'healthy'], nutritionalInfo: { calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2 } },
  { name: 'Coriander (Dhania)', category: 'leafy-greens', description: 'Aromatic fresh coriander', unit: 'bunch', basePrice: 15, shelfLifeDays: 5, tags: ['herb', 'aromatic', 'garnish'], nutritionalInfo: { calories: 23, protein: 2.1, carbs: 3.7, fat: 0.5, fiber: 2.8 } },
  { name: 'Mint (Pudina)', category: 'leafy-greens', description: 'Fresh mint leaves for chutney', unit: 'bunch', basePrice: 10, shelfLifeDays: 5, tags: ['herb', 'refreshing', 'chutney'], nutritionalInfo: { calories: 70, protein: 3.8, carbs: 14.9, fat: 0.9, fiber: 8 } },
  { name: 'Methi (Fenugreek Leaves)', category: 'leafy-greens', description: 'Fresh fenugreek leaves', unit: 'bunch', basePrice: 25, shelfLifeDays: 3, tags: ['greens', 'aromatic', 'healthy'], nutritionalInfo: { calories: 49, protein: 4.4, carbs: 6, fat: 0.9, fiber: 2.7 } },
  
  // Root Vegetables
  { name: 'Carrot (Gajar)', category: 'root-vegetables', description: 'Orange crunchy carrots', unit: 'kg', basePrice: 40, shelfLifeDays: 21, tags: ['root', 'vitamin-a', 'crunchy'], nutritionalInfo: { calories: 41, protein: 0.9, carbs: 10, fat: 0.2, fiber: 2.8 } },
  { name: 'Radish (Mooli)', category: 'root-vegetables', description: 'White fresh radish', unit: 'kg', basePrice: 30, shelfLifeDays: 14, tags: ['root', 'crunchy', 'salad'], nutritionalInfo: { calories: 16, protein: 0.7, carbs: 3.4, fat: 0.1, fiber: 1.6 } },
  { name: 'Beetroot (Chukandar)', category: 'root-vegetables', description: 'Dark red beetroots', unit: 'kg', basePrice: 35, shelfLifeDays: 21, tags: ['root', 'nutritious', 'colorful'], nutritionalInfo: { calories: 43, protein: 1.6, carbs: 10, fat: 0.2, fiber: 2.8 } },
  { name: 'Ginger (Adrak)', category: 'root-vegetables', description: 'Fresh ginger root', unit: 'kg', basePrice: 120, shelfLifeDays: 30, tags: ['spice', 'medicinal', 'aromatic'], nutritionalInfo: { calories: 80, protein: 1.8, carbs: 18, fat: 0.8, fiber: 2 } },
  { name: 'Garlic (Lehsun)', category: 'root-vegetables', description: 'Premium quality garlic bulbs', unit: 'kg', basePrice: 200, shelfLifeDays: 90, tags: ['spice', 'medicinal', 'essential'], nutritionalInfo: { calories: 149, protein: 6.4, carbs: 33, fat: 0.5, fiber: 2.1 } },
  
  // Fruits
  { name: 'Mango (Aam)', category: 'fruits', description: 'Sweet Alphonso mangoes', unit: 'kg', basePrice: 150, shelfLifeDays: 7, tags: ['fruit', 'seasonal', 'sweet'], nutritionalInfo: { calories: 60, protein: 0.8, carbs: 15, fat: 0.4, fiber: 1.6 } },
  { name: 'Banana (Kela)', category: 'fruits', description: 'Fresh yellow bananas', unit: 'dozen', basePrice: 50, shelfLifeDays: 5, tags: ['fruit', 'energy', 'potassium'], nutritionalInfo: { calories: 89, protein: 1.1, carbs: 23, fat: 0.3, fiber: 2.6 } },
  { name: 'Apple (Seb)', category: 'fruits', description: 'Crispy red apples from Kashmir', unit: 'kg', basePrice: 120, shelfLifeDays: 21, tags: ['fruit', 'crunchy', 'healthy'], nutritionalInfo: { calories: 52, protein: 0.3, carbs: 14, fat: 0.2, fiber: 2.4 } },
  { name: 'Papaya (Papita)', category: 'fruits', description: 'Ripe orange papaya', unit: 'kg', basePrice: 40, shelfLifeDays: 7, tags: ['fruit', 'digestive', 'vitamin-c'], nutritionalInfo: { calories: 43, protein: 0.5, carbs: 11, fat: 0.3, fiber: 1.7 } },
  { name: 'Pomegranate (Anar)', category: 'fruits', description: 'Juicy red pomegranate', unit: 'kg', basePrice: 180, shelfLifeDays: 14, tags: ['fruit', 'antioxidant', 'premium'], nutritionalInfo: { calories: 83, protein: 1.7, carbs: 19, fat: 1.2, fiber: 4 } },
  { name: 'Grapes (Angoor)', category: 'fruits', description: 'Seedless green grapes', unit: 'kg', basePrice: 80, shelfLifeDays: 10, tags: ['fruit', 'sweet', 'seedless'], nutritionalInfo: { calories: 69, protein: 0.7, carbs: 18, fat: 0.2, fiber: 0.9 } },
  { name: 'Orange (Santra)', category: 'fruits', description: 'Juicy Nagpur oranges', unit: 'kg', basePrice: 60, shelfLifeDays: 14, tags: ['fruit', 'citrus', 'vitamin-c'], nutritionalInfo: { calories: 47, protein: 0.9, carbs: 12, fat: 0.1, fiber: 2.4 } },
  
  // Grains & Cereals
  { name: 'Rice (Chawal)', category: 'grains-cereals', description: 'Premium Basmati rice', unit: 'kg', basePrice: 80, shelfLifeDays: 365, tags: ['grain', 'staple', 'basmati'], nutritionalInfo: { calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4 } },
  { name: 'Wheat (Gehun)', category: 'grains-cereals', description: 'Whole wheat grains', unit: 'kg', basePrice: 40, shelfLifeDays: 365, tags: ['grain', 'staple', 'whole'], nutritionalInfo: { calories: 339, protein: 13, carbs: 72, fat: 2.5, fiber: 11 } },
  
  // Pulses
  { name: 'Moong Dal (Green Gram)', category: 'pulses-legumes', description: 'Split yellow moong dal', unit: 'kg', basePrice: 120, shelfLifeDays: 365, tags: ['pulse', 'protein', 'dal'], nutritionalInfo: { calories: 347, protein: 24, carbs: 63, fat: 1.2, fiber: 16 } },
  { name: 'Toor Dal (Pigeon Pea)', category: 'pulses-legumes', description: 'Yellow toor dal', unit: 'kg', basePrice: 140, shelfLifeDays: 365, tags: ['pulse', 'protein', 'dal'], nutritionalInfo: { calories: 343, protein: 22, carbs: 62, fat: 1.5, fiber: 15 } },
  { name: 'Chana (Chickpeas)', category: 'pulses-legumes', description: 'Desi chickpeas', unit: 'kg', basePrice: 100, shelfLifeDays: 365, tags: ['pulse', 'protein', 'versatile'], nutritionalInfo: { calories: 364, protein: 19, carbs: 61, fat: 6, fiber: 17 } },
  
  // Spices
  { name: 'Turmeric (Haldi)', category: 'spices-herbs', description: 'Organic turmeric powder', unit: 'kg', basePrice: 300, shelfLifeDays: 365, tags: ['spice', 'medicinal', 'organic'], nutritionalInfo: { calories: 312, protein: 10, carbs: 67, fat: 3, fiber: 21 } },
  { name: 'Red Chilli Powder', category: 'spices-herbs', description: 'Spicy red chilli powder', unit: 'kg', basePrice: 400, shelfLifeDays: 365, tags: ['spice', 'hot', 'essential'], nutritionalInfo: { calories: 282, protein: 12, carbs: 50, fat: 14, fiber: 28 } },
  { name: 'Cumin Seeds (Jeera)', category: 'spices-herbs', description: 'Aromatic cumin seeds', unit: 'kg', basePrice: 500, shelfLifeDays: 365, tags: ['spice', 'aromatic', 'essential'], nutritionalInfo: { calories: 375, protein: 18, carbs: 44, fat: 22, fiber: 11 } }
];

// ==================== HELPER FUNCTIONS ====================

function getRandomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function randomInRange(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ==================== MAIN SEED FUNCTION ====================

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...\n');

    // Wait for connections
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Clear existing data
    console.log('Clearing existing data...');
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Farmer.deleteMany({});
    console.log('✅ Existing data cleared\n');

    // Create categories
    console.log('Creating categories...');
    const createdCategories = await Category.insertMany(categories);
    console.log(`✅ Created ${createdCategories.length} categories\n`);

    const categoryMap = {};
    createdCategories.forEach(cat => {
      categoryMap[cat.slug] = cat._id;
    });

    // Create farmers
    console.log('Creating farmers...');
    const farmers = [];
    
    for (let i = 0; i < farmerProfiles.length; i++) {
      const profile = farmerProfiles[i];
      const location = indianCities[i % indianCities.length];
      const bank = getRandomItem(indianBanks);
      
      const userId = new mongoose.Types.ObjectId();
      const farmer = {
        userId: userId,
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        farmDetails: {
          farmName: profile.farmName,
          farmSize: profile.farmSize,
          farmType: profile.farmType,
          address: {
            street: `Farm Plot ${randomInRange(1, 999)}`,
            city: location.city,
            state: location.state,
            pincode: location.pincode,
            country: 'India'
          },
          coordinates: location.coordinates
        },
        bankDetails: {
          accountNumber: `${randomInRange(10000000, 99999999)}${randomInRange(10000000, 99999999)}`,
          ifscCode: `${bank.substring(0, 4).toUpperCase().replace(/\s/g, '')}0${randomInRange(100000, 999999)}`,
          accountHolderName: profile.name,
          bankName: bank,
          isVerified: Math.random() > 0.3
        },
        documents: [],
        preferences: {
          language: getRandomItem(['en', 'hi', 'mr', 'ta', 'te']),
          notifications: {
            email: true,
            sms: true,
            push: true
          }
        },
        statistics: {
          totalProducts: 0,
          activeProducts: 0,
          totalOrders: randomInRange(10, 500),
          completedOrders: randomInRange(5, 450),
          totalEarnings: randomInRange(50000, 500000),
          averageRating: Math.round((3.5 + Math.random() * 1.5) * 10) / 10,
          totalReviews: randomInRange(5, 100)
        },
        isVerified: Math.random() > 0.2,
        isActive: true,
        verifiedAt: Math.random() > 0.2 ? new Date(Date.now() - randomInRange(30, 365) * 24 * 60 * 60 * 1000) : null,
        lastLoginAt: new Date(Date.now() - randomInRange(0, 7) * 24 * 60 * 60 * 1000)
      };
      
      // Add documents
      if (profile.farmType === 'organic') {
        farmer.documents.push({
          type: 'organic_certificate',
          documentUrl: 'https://example.com/organic-cert.pdf',
          documentNumber: `ORG-${randomInRange(100000, 999999)}`,
          isVerified: true,
          uploadedAt: new Date(Date.now() - randomInRange(30, 365) * 24 * 60 * 60 * 1000)
        });
      }
      
      farmer.documents.push(
        {
          type: 'aadhar',
          documentUrl: 'https://example.com/aadhar.pdf',
          documentNumber: `${randomInRange(1000, 9999)} ${randomInRange(1000, 9999)} ${randomInRange(1000, 9999)}`,
          isVerified: true,
          uploadedAt: new Date(Date.now() - randomInRange(30, 365) * 24 * 60 * 60 * 1000)
        },
        {
          type: 'land_ownership',
          documentUrl: 'https://example.com/land-doc.pdf',
          documentNumber: `LAND-${randomInRange(100000, 999999)}`,
          isVerified: Math.random() > 0.3,
          uploadedAt: new Date(Date.now() - randomInRange(30, 365) * 24 * 60 * 60 * 1000)
        }
      );
      
      farmers.push(farmer);
    }
    
    const createdFarmers = await Farmer.insertMany(farmers);
    console.log(`✅ Created ${createdFarmers.length} farmers\n`);

    // Create farmer specialization map
    const farmersBySpecialization = {};
    createdFarmers.forEach(farmer => {
      const profile = farmerProfiles.find(p => p.email === farmer.email);
      profile.specialization.forEach(spec => {
        if (!farmersBySpecialization[spec]) {
          farmersBySpecialization[spec] = [];
        }
        farmersBySpecialization[spec].push({
          _id: farmer.userId,
          name: farmer.name,
          location: farmer.farmDetails.address,
          coordinates: farmer.farmDetails.coordinates,
          isOrganic: farmer.farmDetails.farmType === 'organic'
        });
      });
    });

    // Create products
    console.log('Creating products...');
    const products = [];
    
    productTemplates.forEach(template => {
      const productsPerTemplate = randomInRange(3, 8);
      const specializedFarmers = farmersBySpecialization[template.category] || [];
      
      for (let i = 0; i < productsPerTemplate; i++) {
        const farmer = specializedFarmers.length > 0 
          ? getRandomItem(specializedFarmers)
          : {
              _id: getRandomItem(createdFarmers).userId,
              name: getRandomItem(createdFarmers).name,
              location: getRandomItem(indianCities),
              coordinates: getRandomItem(indianCities).coordinates,
              isOrganic: Math.random() > 0.7
            };
        
        const isOrganic = farmer.isOrganic && Math.random() > 0.3;
        const isFeatured = Math.random() > 0.85;
        
        const daysAgo = randomInRange(0, 30);
        const harvestDate = new Date();
        harvestDate.setDate(harvestDate.getDate() - daysAgo);
        
        const expiryDate = new Date(harvestDate.getTime() + template.shelfLifeDays * 24 * 60 * 60 * 1000);
        const daysUntilExpiry = Math.ceil((expiryDate - new Date()) / (1000 * 60 * 60 * 24));
        const isUrgent = daysUntilExpiry <= 2 && daysUntilExpiry > 0;
        
        const priceVariation = 1 + (Math.random() * 0.4 - 0.2);
        const price = Math.round(template.basePrice * priceVariation);
        const stock = randomInRange(10, 200);
        const discountPercent = isUrgent ? randomInRange(15, 30) : 0;
        
        const productId = `PRD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}-${i}`;
        const imageUrl = productImages[template.name] || 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?w=800';
        
        const product = {
          productId: productId,
          name: template.name,
          description: template.description,
          category: categoryMap[template.category],
          farmerId: farmer._id,
          farmerName: farmer.name,
          farmerLocation: {
            city: farmer.location.city,
            state: farmer.location.state,
            pincode: farmer.location.pincode,
            coordinates: farmer.coordinates
          },
          images: [
            { url: imageUrl, isPrimary: true },
            { url: `${imageUrl}&crop=entropy&fit=crop`, isPrimary: false }
          ],
          price: isUrgent ? Math.round(price * (1 - discountPercent / 100)) : price,
          originalPrice: price,
          discountPercent: discountPercent,
          unit: template.unit,
          stock: stock,
          minOrderQuantity: template.unit === 'kg' ? 1 : (template.unit === 'bunch' ? 1 : 1),
          maxOrderQuantity: template.unit === 'kg' ? 50 : (template.unit === 'piece' ? 20 : 10),
          harvestDate: harvestDate,
          expiryDate: expiryDate,
          shelfLifeDays: template.shelfLifeDays,
          isOrganic: isOrganic,
          isFeatured: isFeatured,
          isUrgent: isUrgent,
          isExpired: daysUntilExpiry <= 0,
          isActive: daysUntilExpiry > 0,
          certifications: isOrganic ? [
            { 
              name: 'Organic India Certification', 
              issuedBy: 'NPOP',
              certificateUrl: 'https://example.com/organic-cert.pdf'
            }
          ] : [],
          nutritionalInfo: template.nutritionalInfo,
          tags: [...template.tags, farmer.location.state.toLowerCase()],
          views: randomInRange(0, 500),
          orders: randomInRange(0, 100),
          rating: {
            average: Math.round((3 + Math.random() * 2) * 10) / 10,
            count: randomInRange(0, 50)
          }
        };
        
        products.push(product);
      }
    });

    const createdProducts = await Product.insertMany(products);
    console.log(`✅ Created ${createdProducts.length} products\n`);

    // Update farmer statistics
    console.log('Updating farmer statistics...');
    for (const farmer of createdFarmers) {
      const farmerProducts = createdProducts.filter(p => p.farmerId.toString() === farmer.userId.toString());
      const activeProducts = farmerProducts.filter(p => p.isActive);
      
      await Farmer.findByIdAndUpdate(farmer._id, {
        'statistics.totalProducts': farmerProducts.length,
        'statistics.activeProducts': activeProducts.length
      });
    }
    console.log('✅ Farmer statistics updated\n');

    // Statistics
    console.log('📊 Seeding Statistics:');
    console.log(`   Categories: ${createdCategories.length}`);
    console.log(`   Farmers: ${createdFarmers.length}`);
    console.log(`   Products: ${createdProducts.length}`);
    console.log(`   Organic Products: ${createdProducts.filter(p => p.isOrganic).length}`);
    console.log(`   Urgent Products: ${createdProducts.filter(p => p.isUrgent).length}`);
    console.log(`   Featured Products: ${createdProducts.filter(p => p.isFeatured).length}`);
    console.log(`   Active Products: ${createdProducts.filter(p => p.isActive).length}`);
    console.log(`   Verified Farmers: ${createdFarmers.filter(f => f.isVerified).length}`);
    
    console.log('\n✅ Database seeding completed successfully!');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await productConnection.close();
    await farmerConnection.close();
    console.log('\n🔌 Database connections closed');
    process.exit(0);
  }
}

// Run the seed function
seedDatabase();