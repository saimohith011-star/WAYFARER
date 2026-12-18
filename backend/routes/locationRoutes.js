const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getGoogleApiKey,
  autocompleteIndianLocations,
  getPlaceDetails,
  lookupIndianPincode,
  reverseGeocodeIndianCoords,
} = require('../config/googlePlaces');

// Lightweight per-user / IP sliding-window rate limiter (60 location requests / minute)
const rateBucket = new Map();
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 60;

function locationRateLimiter(req, res, next) {
  const key = String(req.user?.email || req.ip || 'anon');
  const now = Date.now();
  const timestamps = (rateBucket.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);

  if (timestamps.length >= RATE_MAX_REQUESTS) {
    return res.status(429).json({
      success: false,
      message: 'Too many location search requests. Please wait a moment and try again.',
    });
  }

  timestamps.push(now);
  rateBucket.set(key, timestamps);
  next();
}

// Safe configuration status check (never exposes API keys)
router.get('/status', protect, (req, res) => {
  res.json({
    success: true,
    configured: Boolean(getGoogleApiKey()),
  });
});

// 1. Autocomplete (India-restricted via Google Places API New)
router.get('/autocomplete', protect, locationRateLimiter, async (req, res) => {
  try {
    const { input, sessionToken } = req.query;
    const predictions = await autocompleteIndianLocations({ input, sessionToken });
    res.json({
      success: true,
      predictions,
    });
  } catch (error) {
    console.error(`[Locations] Autocomplete error (${error.status || 500}):`, error.message);
    res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Location autocomplete failed',
    });
  }
});

// 2. Place Details (retrieves verified coordinates & address components)
router.get('/details/:placeId', protect, locationRateLimiter, async (req, res) => {
  try {
    const { sessionToken } = req.query;
    const location = await getPlaceDetails({
      placeId: req.params.placeId,
      sessionToken,
    });
    res.json({
      success: true,
      location,
    });
  } catch (error) {
    console.error(`[Locations] Place Details error (${error.status || 500}):`, error.message);
    res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to retrieve place details',
    });
  }
});

// 3. Six-digit Indian PIN code lookup
router.get('/pincode/:pincode', protect, locationRateLimiter, async (req, res) => {
  try {
    const location = await lookupIndianPincode(req.params.pincode);
    res.json({
      success: true,
      location,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message || 'PIN code lookup failed',
    });
  }
});

// 4. Reverse geocoding from live GPS coordinates
router.get('/reverse', protect, locationRateLimiter, async (req, res) => {
  try {
    const { lat, lng } = req.query;
    const location = await reverseGeocodeIndianCoords({
      latitude: lat,
      longitude: lng,
    });
    res.json({
      success: true,
      location,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Reverse geocoding failed',
    });
  }
});

module.exports = router;
