
// routes/token.js
const express = require('express');
const router = express.Router();
const RefreshToken = require('../models/RefreshToken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'farmease_secret';
const JWT_EXPIRES_IN = '15m';
const REFRESH_TOKEN_EXPIRES_IN = 7 * 24 * 60 * 60 * 1000;

// Refresh access token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required' });
    }
    
    const tokenDoc = await RefreshToken.findOne({ token: refreshToken });
    
    if (!tokenDoc || !tokenDoc.isActive()) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }
    
    const user = await User.findById(tokenDoc.userId);
    
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }
    
    // Generate new tokens
    const newAccessToken = jwt.sign(
      { 
        id: user._id, 
        email: user.email, 
        role: user.role,
        name: user.name
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
    
    const newRefreshToken = crypto.randomBytes(40).toString('hex');
    
    // Revoke old refresh token and create new one
    tokenDoc.isRevoked = true;
    tokenDoc.revokedAt = new Date();
    tokenDoc.replacedByToken = newRefreshToken;
    await tokenDoc.save();
    
    await RefreshToken.create({
      userId: user._id,
      token: newRefreshToken,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRES_IN),
      createdByIp: req.ip
    });
    
    // Create audit log
    await AuditLog.create({
      userId: user._id,
      action: 'token_refresh',
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Revoke refresh token
router.post('/revoke', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required' });
    }
    
    await RefreshToken.updateOne(
      { token: refreshToken },
      { 
        isRevoked: true,
        revokedAt: new Date(),
        revokedByIp: req.ip
      }
    );
    
    res.json({ message: 'Token revoked successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;