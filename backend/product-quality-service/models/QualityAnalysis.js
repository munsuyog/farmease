// models/QualityAnalysis.js
const mongoose = require('mongoose');

const qualityAnalysisSchema = new mongoose.Schema({
  analysisId: {
    type: String,
    unique: true,
    required: true
  },
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    index: true
  },
  imageUrl: {
    type: String,
    required: true
  },
  cropType: {
    type: String,
    required: true
  },
  prediction: {
    disease: String,
    confidence: Number,
    isHealthy: Boolean,
    severity: {
      type: String,
      enum: ['none', 'low', 'medium', 'high', 'severe']
    }
  },
  recommendations: [{
    type: String
  }],
  treatmentSuggestions: [{
    treatment: String,
    type: String, // organic, chemical, cultural
    effectiveness: Number
  }],
  metadata: {
    imageSize: Number,
    imageFormat: String,
    processingTime: Number,
    modelVersion: String
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  errorMessage: String
}, { timestamps: true });

qualityAnalysisSchema.index({ farmerId: 1, createdAt: -1 });
qualityAnalysisSchema.index({ status: 1 });

// Auto-generate analysisId
qualityAnalysisSchema.pre('save', async function(next) {
  if (!this.analysisId) {
    this.analysisId = `QA-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }
  next();
});

module.exports = mongoose.model('QualityAnalysis', qualityAnalysisSchema);

