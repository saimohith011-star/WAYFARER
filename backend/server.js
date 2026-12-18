require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');
const { getServerMapboxToken } = require('./config/mapbox');
const { getGoogleApiKey } = require('./config/googlePlaces');

// Route imports
const authRoutes = require('./routes/authRoutes');
const convoyRoutes = require('./routes/convoyRoutes');
const journeyRoutes = require('./routes/journeyRoutes');
const locationRoutes = require('./routes/locationRoutes');
const mapboxRoutes = require('./routes/mapboxRoutes');
const ledgerRoutes = require('./routes/ledgerRoutes');
const photoRoutes = require('./routes/photoRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB (with graceful fallback)
connectDB();

// Middleware
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Request logger
app.use((req, res, next) => {
  console.log(`[API] ${req.method} ${req.url}`);
  next();
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/convoy', convoyRoutes);
app.use('/api/journeys', journeyRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/mapbox', mapboxRoutes);
app.use('/api/ledger', ledgerRoutes);
app.use('/api/photos', photoRoutes);
app.use('/api/payment', paymentRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Wayfarer Group Travel Coordination Hub Backend',
    timestamp: new Date().toISOString(),
    features: {
      auth: 'email + phone registration active',
      trial: '3-day free trial active',
      payment: 'Razorpay / Stripe ₹49 & ₹69 INR active',
      kickRider: 'Captain group creator kick rider enabled',
      cloudinary: 'Cloudinary media vault active',
      googlePlacesSearch: Boolean(getGoogleApiKey())
        ? 'Google Places API (New) Indian search active'
        : 'GOOGLE_MAPS_API_KEY missing in backend/.env',
      mapboxDirections: Boolean(getServerMapboxToken())
        ? 'Mapbox Directions API active'
        : 'MAPBOX_ACCESS_TOKEN missing in backend/.env',
      riderJourneys: 'Independent per-rider journeys active',
    },
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[Error Handler]', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
  });
});

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`  Wayfarer API Server running on port ${PORT}`);
  console.log(`  http://localhost:${PORT}/api/health`);
  console.log(`=======================================================`);
});
