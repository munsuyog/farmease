// middleware/farmerAuth.js
const axios = require('axios');

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://auth-service:3000';

module.exports = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const response = await axios.post(`${AUTH_SERVICE_URL}/api/auth/verify`, { token });
    
    if (response.data.valid && response.data.user.role === 'farmer') {
      req.user = response.data.user;
      next();
    } else {
      return res.status(403).json({ error: 'Farmer access required' });
    }
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

