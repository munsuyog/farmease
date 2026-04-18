// routes/earnings.js
const express = require('express');
const router = express.Router();
const Earnings = require('../models/Earnings');
const farmerAuth = require('../middleware/auth');

// Get earnings history
router.get('/', farmerAuth, async (req, res) => {
  try {
    const { status, startDate, endDate, limit = 20, page = 1 } = req.query;
    
    const query = { farmerId: req.user.id };
    
    if (status) query.payoutStatus = status;
    
    if (startDate || endDate) {
      query.orderDate = {};
      if (startDate) query.orderDate.$gte = new Date(startDate);
      if (endDate) query.orderDate.$lte = new Date(endDate);
    }
    
    const earnings = await Earnings.find(query)
      .sort({ orderDate: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Earnings.countDocuments(query);
    
    res.json({
      earnings,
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

// Get earnings summary
router.get('/summary', farmerAuth, async (req, res) => {
  try {
    const { period = 'all' } = req.query;
    
    let dateFilter = {};
    const now = new Date();
    
    if (period === 'today') {
      dateFilter = {
        $gte: new Date(now.setHours(0, 0, 0, 0)),
        $lte: new Date(now.setHours(23, 59, 59, 999))
      };
    } else if (period === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      dateFilter = { $gte: weekAgo };
    } else if (period === 'month') {
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      dateFilter = { $gte: monthAgo };
    }
    
    const matchFilter = { farmerId: new mongoose.Types.ObjectId(req.user.id) };
    if (Object.keys(dateFilter).length > 0) {
      matchFilter.orderDate = dateFilter;
    }
    
    const summary = await Earnings.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          totalEarnings: { $sum: '$netEarnings' },
          totalOrders: { $sum: 1 },
          pendingPayout: {
            $sum: {
              $cond: [{ $eq: ['$payoutStatus', 'pending'] }, '$netEarnings', 0]
            }
          },
          completedPayout: {
            $sum: {
              $cond: [{ $eq: ['$payoutStatus', 'completed'] }, '$netEarnings', 0]
            }
          },
          totalPlatformFee: { $sum: '$platformFee' },
          totalTax: { $sum: '$taxDeducted' }
        }
      }
    ]);
    
    res.json(summary[0] || {
      totalEarnings: 0,
      totalOrders: 0,
      pendingPayout: 0,
      completedPayout: 0,
      totalPlatformFee: 0,
      totalTax: 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Request payout
router.post('/payout/request', farmerAuth, async (req, res) => {
  try {
    const pendingEarnings = await Earnings.find({
      farmerId: req.user.id,
      payoutStatus: 'pending'
    });
    
    if (pendingEarnings.length === 0) {
      return res.status(400).json({ error: 'No pending earnings to payout' });
    }
    
    const totalAmount = pendingEarnings.reduce((sum, e) => sum + e.netEarnings, 0);
    
    // Update all to processing
    await Earnings.updateMany(
      {
        farmerId: req.user.id,
        payoutStatus: 'pending'
      },
      {
        payoutStatus: 'processing'
      }
    );
    
    res.json({
      message: 'Payout request submitted',
      totalAmount,
      earningsCount: pendingEarnings.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
