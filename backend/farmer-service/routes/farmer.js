// routes/farmer.js - Updated for microservices architecture
const express = require('express');
const router = express.Router();
const Farmer = require('../models/Farmer');
const axios = require('axios');
const farmerAuth = require('../middleware/auth');

// Service URLs
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:3003';

// ==================== PUBLIC ROUTES ====================

// Get nearby farmers (Public)
router.get('/nearby', async (req, res) => {
  try {
    const { 
      latitude, 
      longitude, 
      radius = 50, // Default radius in kilometers
      limit = 20,
      page = 1,
      farmType, // organic, conventional, mixed
      verified, // true/false
      minRating,
      sortBy = 'distance' // distance, rating, products
    } = req.query;

    // Validate coordinates
    if (!latitude || !longitude) {
      return res.status(400).json({ 
        error: 'Latitude and longitude are required',
        example: '/api/farmer/nearby?latitude=19.0760&longitude=72.8777'
      });
    }

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    const radiusInKm = parseFloat(radius);

    // Build query
    const query = { 
      isActive: true,
      'farmDetails.coordinates.latitude': { $exists: true },
      'farmDetails.coordinates.longitude': { $exists: true }
    };

    if (farmType) query['farmDetails.farmType'] = farmType;
    if (verified === 'true') query.isVerified = true;
    if (minRating) query['statistics.averageRating'] = { $gte: parseFloat(minRating) };

    // Get all farmers matching the criteria
    const farmers = await Farmer.find(query)
      .select('userId name email phone farmDetails statistics isVerified createdAt')
      .lean();

    // Calculate distance for each farmer using Haversine formula
    const farmersWithDistance = farmers.map(farmer => {
      const farmerLat = farmer.farmDetails.coordinates.latitude;
      const farmerLon = farmer.farmDetails.coordinates.longitude;
      
      const distance = calculateDistance(lat, lon, farmerLat, farmerLon);
      
      return {
        ...farmer,
        distance: Math.round(distance * 10) / 10 // Round to 1 decimal
      };
    });

    // Filter by radius
    const nearbyFarmers = farmersWithDistance.filter(f => f.distance <= radiusInKm);

    // Sort farmers
    let sortedFarmers = nearbyFarmers;
    if (sortBy === 'distance') {
      sortedFarmers = nearbyFarmers.sort((a, b) => a.distance - b.distance);
    } else if (sortBy === 'rating') {
      sortedFarmers = nearbyFarmers.sort((a, b) => 
        (b.statistics.averageRating || 0) - (a.statistics.averageRating || 0)
      );
    } else if (sortBy === 'products') {
      sortedFarmers = nearbyFarmers.sort((a, b) => 
        (b.statistics.activeProducts || 0) - (a.statistics.activeProducts || 0)
      );
    }

    // Pagination
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedFarmers = sortedFarmers.slice(startIndex, endIndex);

    // Format response
    const formattedFarmers = paginatedFarmers.map(farmer => ({
      id: farmer.userId,
      name: farmer.name,
      farmName: farmer.farmDetails.farmName,
      farmType: farmer.farmDetails.farmType,
      location: {
        city: farmer.farmDetails.address.city,
        state: farmer.farmDetails.address.state,
        pincode: farmer.farmDetails.address.pincode,
        coordinates: farmer.farmDetails.coordinates
      },
      distance: farmer.distance,
      distanceUnit: 'km',
      statistics: {
        totalProducts: farmer.statistics.totalProducts,
        activeProducts: farmer.statistics.activeProducts,
        rating: farmer.statistics.averageRating,
        reviews: farmer.statistics.totalReviews,
        completedOrders: farmer.statistics.completedOrders
      },
      isVerified: farmer.isVerified,
      farmSize: farmer.farmDetails.farmSize,
      memberSince: farmer.createdAt
    }));

    res.json({
      success: true,
      total: nearbyFarmers.length,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(nearbyFarmers.length / parseInt(limit)),
      searchRadius: radiusInKm,
      searchCenter: { latitude: lat, longitude: lon },
      farmers: formattedFarmers
    });

  } catch (error) {
    console.error('Nearby farmers error:', error);
    res.status(500).json({ error: error.message });
  }
});



// Get farmer's products - Proxy to Product Service (Public)
router.get('/:id/products', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if farmer exists
    const farmer = await Farmer.findOne({ userId: id, isActive: true })
      .select('userId name farmDetails.farmName')
      .lean();
      
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer not found' });
    }

    // Forward request to Product Service
    const productResponse = await axios.get(
      `${PRODUCT_SERVICE_URL}/api/products`,
      {
        params: {
          farmerId: id,
          ...req.query // Pass all query parameters
        }
      }
    );

    // Add farmer info to response
    const response = {
      success: true,
      farmer: {
        id: farmer.userId,
        name: farmer.name,
        farmName: farmer.farmDetails.farmName
      },
      ...productResponse.data
    };

    res.json(response);

  } catch (error) {
    console.error('Get farmer products error:', error);
    
    // Handle product service errors
    if (error.response) {
      return res.status(error.response.status).json(error.response.data);
    }
    
    res.status(500).json({ 
      error: 'Failed to fetch farmer products',
      message: error.message 
    });
  }
});

// Search farmers (Public)
router.get('/search/query', async (req, res) => {
  try {
    const {
      q, // search query
      city,
      state,
      farmType,
      verified,
      minRating,
      limit = 20,
      page = 1
    } = req.query;

    const query = { isActive: true };

    // Text search
    if (q) {
      query.$or = [
        { name: new RegExp(q, 'i') },
        { 'farmDetails.farmName': new RegExp(q, 'i') }
      ];
    }

    // Location filters
    if (city) query['farmDetails.address.city'] = new RegExp(city, 'i');
    if (state) query['farmDetails.address.state'] = new RegExp(state, 'i');
    if (farmType) query['farmDetails.farmType'] = farmType;
    if (verified === 'true') query.isVerified = true;
    if (minRating) query['statistics.averageRating'] = { $gte: parseFloat(minRating) };

    const farmers = await Farmer.find(query)
      .select('userId name farmDetails statistics isVerified createdAt')
      .sort({ 'statistics.averageRating': -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean();

    const total = await Farmer.countDocuments(query);

    res.json({
      success: true,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / parseInt(limit)),
      farmers: farmers.map(f => ({
        id: f.userId,
        name: f.name,
        farmName: f.farmDetails.farmName,
        farmType: f.farmDetails.farmType,
        location: {
          city: f.farmDetails.address.city,
          state: f.farmDetails.address.state
        },
        statistics: {
          activeProducts: f.statistics.activeProducts,
          rating: f.statistics.averageRating,
          reviews: f.statistics.totalReviews
        },
        isVerified: f.isVerified,
        memberSince: f.createdAt
      }))
    });

  } catch (error) {
    console.error('Search farmers error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==================== AUTHENTICATED ROUTES ====================

// Upload document (Authenticated)
router.post('/documents', farmerAuth, async (req, res) => {
  try {
    const { type, documentUrl, documentNumber } = req.body;
    
    const farmer = await Farmer.findOne({ userId: req.user.id });
    
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer profile not found' });
    }
    
    farmer.documents.push({
      type,
      documentUrl,
      documentNumber,
      isVerified: false
    });
    
    await farmer.save();
    
    res.json(farmer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get dashboard statistics (Authenticated)
router.get('/dashboard/stats', farmerAuth, async (req, res) => {
  try {
    const farmer = await Farmer.findOne({ userId: req.user.id });
    
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer profile not found' });
    }

    // Get product statistics from Product Service
    let productStats = null;
    try {
      const productResponse = await axios.get(
        `${PRODUCT_SERVICE_URL}/api/inventory/summary`,
        {
          headers: { Authorization: req.headers.authorization }
        }
      );
      productStats = productResponse.data;
    } catch (error) {
      console.error('Error fetching product stats:', error.message);
    }
    
    res.json({
      statistics: farmer.statistics,
      isVerified: farmer.isVerified,
      profileCompleteness: calculateProfileCompleteness(farmer),
      productStats: productStats || {
        totalProducts: farmer.statistics.totalProducts,
        activeProducts: farmer.statistics.activeProducts
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== HELPER FUNCTIONS ====================

// Haversine formula to calculate distance between two coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance;
}

function toRad(degrees) {
  return degrees * (Math.PI / 180);
}

function calculateProfileCompleteness(farmer) {
  let score = 0;
  const total = 100;
  
  if (farmer.name) score += 10;
  if (farmer.email) score += 10;
  if (farmer.phone) score += 10;
  if (farmer.farmDetails?.farmName) score += 15;
  if (farmer.farmDetails?.address?.city) score += 15;
  if (farmer.bankDetails?.accountNumber) score += 20;
  if (farmer.documents?.length > 0) score += 20;
  
  return { score, total, percentage: (score / total) * 100 };
}

// Get farmer profile (Authenticated)
router.get('/profile/me', farmerAuth, async (req, res) => {
  try {
    const farmer = await Farmer.findOne({ userId: req.user.id });
    
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer profile not found' });
    }
    
    res.json(farmer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create/Update farmer profile (Authenticated)
router.post('/profile', farmerAuth, async (req, res) => {
  try {
    const {
      name,
      phone,
      farmDetails,
      bankDetails,
      preferences
    } = req.body;
    
    let farmer = await Farmer.findOne({ userId: req.user.id });
    
    if (farmer) {
      // Update existing profile
      farmer.name = name || farmer.name;
      farmer.phone = phone || farmer.phone;
      if (farmDetails) farmer.farmDetails = { ...farmer.farmDetails, ...farmDetails };
      if (bankDetails) farmer.bankDetails = { ...farmer.bankDetails, ...bankDetails };
      if (preferences) farmer.preferences = { ...farmer.preferences, ...preferences };
      
      await farmer.save();
    } else {
      // Create new profile
      farmer = await Farmer.create({
        userId: req.user.id,
        name: name || req.user.name,
        email: req.user.email,
        phone,
        farmDetails,
        bankDetails,
        preferences
      });
    }
    
    res.json(farmer);
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: error.message });
  }
});

// Get my products (Authenticated - via Product Service)
router.get('/my-products', farmerAuth, async (req, res) => {
  try {
    const { limit = 20, page = 1, status, sortBy = 'createdAt', order = 'desc' } = req.query;

    // Forward request to Product Service
    const productResponse = await axios.get(
      `${PRODUCT_SERVICE_URL}/api/products`,
      {
        params: {
          farmerId: req.user.id,
          limit,
          page,
          sortBy,
          order,
          status
        }
      }
    );

    res.json({
      success: true,
      farmerId: req.user.id,
      ...productResponse.data
    });

  } catch (error) {
    console.error('Error fetching my-products:', error.message);

    if (error.response) {
      return res.status(error.response.status).json(error.response.data);
    }

    res.status(500).json({
      error: 'Failed to fetch products for farmer',
      message: error.message
    });
  }
});


// Create a new product (Authenticated - via Product Service)
router.post('/my-products', farmerAuth, async (req, res) => {
  try {
    // Forward Authorization header to product-service
    const headers = {
      Authorization: req.headers.authorization
    };

    console.log(req.headers)

    // Attach farmerId to request body automatically
    const body = {
      ...req.body,
      farmerId: req.user.id
    };

    // Forward product creation request
    const productResponse = await axios.post(
      `${PRODUCT_SERVICE_URL}/api/products`,
      body,
      { headers }
    );

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product: productResponse.data
    });

  } catch (error) {
    console.error('Error creating product:', error.message);

    if (error.response) {
      return res
        .status(error.response.status)
        .json(error.response.data);
    }

    res.status(500).json({
      error: 'Failed to create product',
      message: error.message
    });
  }
});

// Get farmer by ID (Public)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { includeProducts = 'true' } = req.query;

    // Find farmer
    const farmer = await Farmer.findOne({ 
      userId: id,
      isActive: true 
    })
    .select('-bankDetails -documents.documentNumber -email') // Exclude sensitive info
    .lean();

    if (!farmer) {
      return res.status(404).json({ 
        error: 'Farmer not found',
        farmerId: id 
      });
    }

    // Get farmer's products from Product Service if requested
    let productsData = null;
    if (includeProducts === 'true') {
      try {
        const productResponse = await axios.get(
          `${PRODUCT_SERVICE_URL}/api/products`,
          {
            params: {
              farmerId: farmer.userId,
              isActive: true,
              limit: 20,
              sortBy: 'createdAt',
              order: 'desc'
            }
          }
        );
        productsData = productResponse.data;
      } catch (error) {
        console.error('Error fetching products from product service:', error.message);
        // Continue without products if service is unavailable
      }
    }

    // Format response
    const response = {
      success: true,
      farmer: {
        id: farmer.userId,
        name: farmer.name,
        phone: farmer.phone,
        farmDetails: {
          farmName: farmer.farmDetails.farmName,
          farmSize: farmer.farmDetails.farmSize,
          farmType: farmer.farmDetails.farmType,
          address: {
            city: farmer.farmDetails.address.city,
            state: farmer.farmDetails.address.state,
            pincode: farmer.farmDetails.address.pincode,
            country: farmer.farmDetails.address.country
          },
          coordinates: farmer.farmDetails.coordinates
        },
        statistics: {
          totalProducts: farmer.statistics.totalProducts,
          activeProducts: farmer.statistics.activeProducts,
          totalOrders: farmer.statistics.totalOrders,
          completedOrders: farmer.statistics.completedOrders,
          averageRating: farmer.statistics.averageRating,
          totalReviews: farmer.statistics.totalReviews
        },
        isVerified: farmer.isVerified,
        verifiedAt: farmer.verifiedAt,
        memberSince: farmer.createdAt,
        certifications: farmer.farmDetails.farmType === 'organic' ? [
          {
            type: 'Organic',
            verified: farmer.isVerified
          }
        ] : []
      }
    };

    // Add products if they were fetched successfully
    if (productsData && productsData.products) {
      response.products = {
        total: productsData.pagination?.total || productsData.products.length,
        items: productsData.products
      };
    }

    res.json(response);

  } catch (error) {
    console.error('Get farmer by ID error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;