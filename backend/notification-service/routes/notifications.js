// routes/notifications.js
const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const axios = require('axios');
const nodemailer = require('nodemailer');

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://auth-service:3000';

// Auth middleware
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    
    const response = await axios.post(`${AUTH_SERVICE_URL}/api/auth/verify`, { token });
    if (response.data.valid) {
      req.user = response.data.user;
      next();
    } else {
      return res.status(401).json({ error: 'Invalid token' });
    }
  } catch (error) {
    return res.status(401).json({ error: 'Authentication failed' });
  }
};

// Email configuration
const emailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// Create notification (internal use or webhook)
router.post('/', async (req, res) => {
  try {
    const {
      userId,
      userRole,
      type,
      title,
      message,
      metadata,
      priority,
      channels,
      scheduledFor,
      expiresAt
    } = req.body;
    
    const notification = await Notification.create({
      userId,
      userRole,
      type,
      title,
      message,
      metadata,
      priority: priority || 'medium',
      channels: {
        email: { sent: false },
        sms: { sent: false },
        push: { sent: false },
        inApp: { sent: true, sentAt: new Date(), status: 'sent' }
      },
      scheduledFor,
      expiresAt
    });
    
    // Send through requested channels
    if (channels?.email) {
      await sendEmail(notification);
    }
    
    if (channels?.sms) {
      await sendSMS(notification);
    }
    
    if (channels?.push) {
      await sendPush(notification);
    }
    
    res.status(201).json(notification);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user notifications
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { unreadOnly, type, limit = 20, page = 1 } = req.query;
    
    const query = { userId: req.user.id };
    if (unreadOnly === 'true') query.isRead = false;
    if (type) query.type = type;
    
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({ userId: req.user.id, isRead: false });
    
    res.json({
      notifications,
      unreadCount,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark as read
router.patch('/:id/read', authMiddleware, async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    
    if (!notification) return res.status(404).json({ error: 'Notification not found' });
    res.json(notification);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark all as read
router.patch('/mark-all-read', authMiddleware, async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.user.id, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete notification
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });
    
    if (!notification) return res.status(404).json({ error: 'Notification not found' });
    res.json({ message: 'Notification deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Send email
async function sendEmail(notification) {
  try {
    if (!process.env.SMTP_USER) {
      console.log('Email not configured, skipping...');
      return;
    }
    
    const mailOptions = {
      from: process.env.SMTP_FROM || 'FarmEase <noreply@farmease.com>',
      to: notification.metadata?.email || '',
      subject: notification.title,
      html: `
        <h2>${notification.title}</h2>
        <p>${notification.message}</p>
        ${notification.metadata?.link ? `<a href="${notification.metadata.link}">View Details</a>` : ''}
      `
    };
    
    await emailTransporter.sendMail(mailOptions);
    
    await Notification.updateOne(
      { _id: notification._id },
      { 'channels.email': { sent: true, sentAt: new Date(), status: 'sent' } }
    );
  } catch (error) {
    console.error('Email send error:', error);
    await Notification.updateOne(
      { _id: notification._id },
      { 'channels.email': { sent: false, status: 'failed' } }
    );
  }
}

// Send SMS (placeholder)
async function sendSMS(notification) {
  console.log('SMS sending not implemented:', notification.title);
  // Integrate with SMS provider (Twilio, AWS SNS, etc.)
}

// Send push notification (placeholder)
async function sendPush(notification) {
  console.log('Push notification not implemented:', notification.title);
  // Integrate with FCM, APNs, etc.
}

module.exports = router;
