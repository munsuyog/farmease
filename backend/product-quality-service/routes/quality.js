// routes/quality.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const QualityAnalysis = require('../models/QualityAnalysis');
const diseaseDetectionModel = require('../ml/diseaseDetection');
const farmerAuth = require('../middleware/farmerAuth');

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only .png, .jpg and .jpeg format allowed!'));
    }
  }
});

// Analyze crop image
router.post('/analyze', farmerAuth, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Image file is required' });
    }

    const { cropType, productId } = req.body;
    
    if (!cropType) {
      return res.status(400).json({ error: 'Crop type is required' });
    }

    // Create analysis record
    const analysis = await QualityAnalysis.create({
      farmerId: req.user.id,
      productId: productId || null,
      imageUrl: `/uploads/${req.file.filename}`,
      cropType,
      status: 'processing',
      metadata: {
        imageSize: req.file.size,
        imageFormat: req.file.mimetype,
        modelVersion: '1.0.0'
      }
    });

    // Run ML prediction
    try {
      const prediction = await diseaseDetectionModel.predict(req.file.path);
      
      const severity = diseaseDetectionModel.getSeverity(
        prediction.confidence,
        prediction.isHealthy
      );
      
      const recommendations = diseaseDetectionModel.getRecommendations(
        prediction.disease,
        severity
      );
      
      const treatmentSuggestions = diseaseDetectionModel.getTreatmentSuggestions(
        prediction.disease
      );

      // Update analysis with results
      analysis.prediction = {
        disease: prediction.disease,
        confidence: prediction.confidence,
        isHealthy: prediction.isHealthy,
        severity
      };
      analysis.recommendations = recommendations;
      analysis.treatmentSuggestions = treatmentSuggestions;
      analysis.metadata.processingTime = prediction.processingTime;
      analysis.status = 'completed';
      
      await analysis.save();

      res.status(200).json({
        analysisId: analysis.analysisId,
        prediction: analysis.prediction,
        recommendations: analysis.recommendations,
        treatmentSuggestions: analysis.treatmentSuggestions,
        imageUrl: analysis.imageUrl,
        processingTime: prediction.processingTime
      });
    } catch (mlError) {
      console.error('ML prediction error:', mlError);
      analysis.status = 'failed';
      analysis.errorMessage = mlError.message;
      await analysis.save();
      
      return res.status(500).json({ 
        error: 'Failed to analyze image', 
        details: mlError.message 
      });
    }
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get analysis history
router.get('/history', farmerAuth, async (req, res) => {
  try {
    const { limit = 20, page = 1, status } = req.query;
    
    const query = { farmerId: req.user.id };
    if (status) query.status = status;
    
    const analyses = await QualityAnalysis.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await QualityAnalysis.countDocuments(query);
    
    res.json({
      analyses,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get analysis by ID
router.get('/:analysisId', farmerAuth, async (req, res) => {
  try {
    const analysis = await QualityAnalysis.findOne({
      analysisId: req.params.analysisId,
      farmerId: req.user.id
    });
    
    if (!analysis) {
      return res.status(404).json({ error: 'Analysis not found' });
    }
    
    res.json(analysis);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get statistics
router.get('/stats/summary', farmerAuth, async (req, res) => {
  try {
    const totalAnalyses = await QualityAnalysis.countDocuments({ 
      farmerId: req.user.id 
    });
    
    const healthyCount = await QualityAnalysis.countDocuments({
      farmerId: req.user.id,
      'prediction.isHealthy': true
    });
    
    const diseasedCount = await QualityAnalysis.countDocuments({
      farmerId: req.user.id,
      'prediction.isHealthy': false
    });
    
    // Get disease breakdown
    const diseaseBreakdown = await QualityAnalysis.aggregate([
      { 
        $match: { 
          farmerId: new mongoose.Types.ObjectId(req.user.id),
          'prediction.isHealthy': false
        } 
      },
      { 
        $group: { 
          _id: '$prediction.disease', 
          count: { $sum: 1 },
          avgConfidence: { $avg: '$prediction.confidence' }
        } 
      },
      { $sort: { count: -1 } }
    ]);
    
    res.json({
      totalAnalyses,
      healthyCount,
      diseasedCount,
      healthyPercentage: totalAnalyses > 0 ? (healthyCount / totalAnalyses) * 100 : 0,
      diseaseBreakdown
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete analysis
router.delete('/:analysisId', farmerAuth, async (req, res) => {
  try {
    const analysis = await QualityAnalysis.findOneAndDelete({
      analysisId: req.params.analysisId,
      farmerId: req.user.id
    });
    
    if (!analysis) {
      return res.status(404).json({ error: 'Analysis not found' });
    }
    
    // Delete associated image file
    const imagePath = path.join(__dirname, '..', analysis.imageUrl);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }
    
    res.json({ message: 'Analysis deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get supported crop types
router.get('/info/crop-types', async (req, res) => {
  try {
    const cropTypes = [
      { value: 'rice', label: 'Rice', diseases: ['Bacterial Blight', 'Brown Spot', 'Leaf Blast', 'Tungro'] },
      { value: 'tomato', label: 'Tomato', diseases: ['Early Blight', 'Late Blight', 'Leaf Mold', 'Septoria Leaf Spot'] },
      { value: 'potato', label: 'Potato', diseases: ['Early Blight', 'Late Blight'] },
      { value: 'corn', label: 'Corn', diseases: ['Common Rust', 'Northern Leaf Blight', 'Gray Leaf Spot'] },
      { value: 'wheat', label: 'Wheat', diseases: ['Leaf Rust', 'Stem Rust', 'Powdery Mildew'] },
      { value: 'cotton', label: 'Cotton', diseases: ['Bacterial Blight', 'Leaf Curl Virus'] }
    ];
    
    res.json(cropTypes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;