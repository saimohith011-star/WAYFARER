const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getServerMapboxToken, calculateDirections } = require('../config/mapbox');

// Safe configuration status check (never leaks server token)
router.get('/status', protect, (req, res) => {
  res.json({
    success: true,
    configured: Boolean(getServerMapboxToken()),
  });
});

// Mapbox Directions API: Calculate driving route(s), distance, and ETA
router.post('/directions', protect, async (req, res) => {
  try {
    const { origin, destination, alternatives = true } = req.body;
    const result = await calculateDirections({ origin, destination, alternatives });
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Route calculation failed',
    });
  }
});

module.exports = router;
