// ml/diseaseDetection.js
const tf = require('@tensorflow/tfjs-node');
const fs = require('fs');
const path = require('path');

class DiseaseDetectionModel {
  constructor() {
    this.model = null;
    this.labels = [
      'Healthy',
      'Bacterial Blight',
      'Brown Spot',
      'Leaf Blast',
      'Tungro',
      'Bacterial Leaf Streak',
      'Early Blight',
      'Late Blight',
      'Leaf Mold',
      'Septoria Leaf Spot',
      'Spider Mites',
      'Target Spot',
      'Yellow Leaf Curl Virus',
      'Mosaic Virus',
      'Powdery Mildew'
    ];
  }

  async loadModel() {
    try {
      // In production, load your trained model
      // this.model = await tf.loadLayersModel('file://./models/crop_disease_model/model.json');
      
      // For demo purposes, create a simple model
      this.model = await this.createDemoModel();
      console.log('ML Model loaded successfully');
      global.mlModel = this.model;
    } catch (error) {
      console.error('Error loading ML model:', error);
    }
  }

  async createDemoModel() {
    // Demo model for development
    const model = tf.sequential({
      layers: [
        tf.layers.conv2d({
          inputShape: [224, 224, 3],
          kernelSize: 3,
          filters: 32,
          activation: 'relu'
        }),
        tf.layers.maxPooling2d({ poolSize: 2 }),
        tf.layers.conv2d({ kernelSize: 3, filters: 64, activation: 'relu' }),
        tf.layers.maxPooling2d({ poolSize: 2 }),
        tf.layers.flatten(),
        tf.layers.dense({ units: 128, activation: 'relu' }),
        tf.layers.dropout({ rate: 0.5 }),
        tf.layers.dense({ units: this.labels.length, activation: 'softmax' })
      ]
    });
    return model;
  }

  async preprocessImage(imagePath) {
    try {
      const imageBuffer = fs.readFileSync(imagePath);
      let tensor = tf.node.decodeImage(imageBuffer, 3);
      
      // Resize to 224x224
      tensor = tf.image.resizeBilinear(tensor, [224, 224]);
      
      // Normalize pixel values to [0, 1]
      tensor = tensor.div(255.0);
      
      // Add batch dimension
      tensor = tensor.expandDims(0);
      
      return tensor;
    } catch (error) {
      throw new Error(`Image preprocessing failed: ${error.message}`);
    }
  }

  async predict(imagePath) {
    try {
      if (!this.model) {
        await this.loadModel();
      }

      const startTime = Date.now();
      
      const tensor = await this.preprocessImage(imagePath);
      const predictions = await this.model.predict(tensor);
      const probabilities = await predictions.data();
      
      // Get top prediction
      const maxProb = Math.max(...probabilities);
      const maxIndex = probabilities.indexOf(maxProb);
      
      const processingTime = Date.now() - startTime;
      
      // Clean up tensors
      tensor.dispose();
      predictions.dispose();
      
      return {
        disease: this.labels[maxIndex],
        confidence: maxProb,
        isHealthy: this.labels[maxIndex] === 'Healthy',
        allPredictions: this.labels.map((label, idx) => ({
          disease: label,
          probability: probabilities[idx]
        })).sort((a, b) => b.probability - a.probability),
        processingTime
      };
    } catch (error) {
      throw new Error(`Prediction failed: ${error.message}`);
    }
  }

  getSeverity(confidence, isHealthy) {
    if (isHealthy) return 'none';
    if (confidence < 0.5) return 'low';
    if (confidence < 0.7) return 'medium';
    if (confidence < 0.85) return 'high';
    return 'severe';
  }

  getRecommendations(disease, severity) {
    const recommendations = {
      'Bacterial Blight': [
        'Remove and destroy infected plant parts immediately',
        'Apply copper-based bactericides',
        'Improve field drainage to reduce moisture',
        'Use disease-free seeds for next planting'
      ],
      'Brown Spot': [
        'Apply fungicides containing mancozeb or chlorothalonil',
        'Ensure proper fertilization with balanced NPK',
        'Improve air circulation between plants',
        'Remove infected leaves and debris'
      ],
      'Leaf Blast': [
        'Apply systemic fungicides like tricyclazole',
        'Maintain optimal nitrogen levels',
        'Ensure proper water management',
        'Use resistant varieties in future plantings'
      ],
      'Early Blight': [
        'Apply fungicides at first sign of disease',
        'Practice crop rotation with non-solanaceous crops',
        'Mulch around plants to prevent soil splash',
        'Remove lower leaves to improve air circulation'
      ],
      'Late Blight': [
        'Apply fungicides containing chlorothalonil or mancozeb',
        'Destroy infected plants immediately',
        'Avoid overhead irrigation',
        'Plant resistant varieties'
      ],
      'Powdery Mildew': [
        'Apply sulfur or potassium bicarbonate sprays',
        'Improve air circulation around plants',
        'Reduce humidity by spacing plants properly',
        'Remove severely infected leaves'
      ],
      'Healthy': [
        'Continue current care practices',
        'Monitor regularly for any changes',
        'Maintain optimal growing conditions',
        'Ensure proper nutrition and watering'
      ]
    };
    
    return recommendations[disease] || [
      'Consult with local agricultural extension office',
      'Monitor plant health closely',
      'Consider soil testing',
      'Maintain good cultural practices'
    ];
  }

  getTreatmentSuggestions(disease) {
    const treatments = {
      'Bacterial Blight': [
        { treatment: 'Copper hydroxide spray', type: 'chemical', effectiveness: 0.75 },
        { treatment: 'Neem oil application', type: 'organic', effectiveness: 0.60 },
        { treatment: 'Remove infected parts', type: 'cultural', effectiveness: 0.85 }
      ],
      'Brown Spot': [
        { treatment: 'Mancozeb fungicide', type: 'chemical', effectiveness: 0.80 },
        { treatment: 'Trichoderma application', type: 'organic', effectiveness: 0.65 },
        { treatment: 'Improve drainage', type: 'cultural', effectiveness: 0.70 }
      ],
      'Powdery Mildew': [
        { treatment: 'Sulfur spray', type: 'organic', effectiveness: 0.75 },
        { treatment: 'Potassium bicarbonate', type: 'organic', effectiveness: 0.70 },
        { treatment: 'Increase spacing', type: 'cultural', effectiveness: 0.60 }
      ]
    };
    
    return treatments[disease] || [
      { treatment: 'Consult agronomist', type: 'cultural', effectiveness: 0.50 }
    ];
  }
}

module.exports = new DiseaseDetectionModel();