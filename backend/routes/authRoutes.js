const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Store } = require('../models/store');
const { protect, getJwtSecret } = require('../middleware/authMiddleware');

const generateToken = (user) => {
  const userId = String(user._id || user.id);
  return jwt.sign(
    {
      id: userId,
      email: String(user.email || '').toLowerCase(),
    },
    getJwtSecret(),
    { expiresIn: '30d' }
  );
};

const calculateTrial = (user) => {
  const trialStart = new Date(user.trialStartDate || Date.now());
  const now = new Date();
  const diffDays = (now - trialStart) / (1000 * 60 * 60 * 24);
  const trialDaysUsed = Math.min(3, Math.max(0, Math.floor(diffDays)));
  const trialDaysLeft = Math.max(0, 3 - trialDaysUsed);
  // Pricing should only trigger once free trial period has fully completed!
  const isTrialExpired = diffDays >= 3 && !user.isProMember;

  return {
    trialDaysTotal: 3,
    trialDaysUsed,
    trialDaysLeft,
    isTrialExpired,
    isProMember: Boolean(user.isProMember),
    subscriptionPlan: user.subscriptionPlan || null,
  };
};

// Register - No vehicle/bike field as requested!
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    // Explicit requirement: Ask phone number of every person in registry page
    if (!phone || phone.trim().length < 7) {
      return res.status(400).json({ message: 'Valid phone number is required for registration' });
    }

    const existingUser = await Store.findUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const newUser = await Store.createUser({
      name,
      email,
      phone,
      password,
    });

    const token = generateToken(newUser);
    const trialInfo = calculateTrial(newUser);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: String(newUser._id || newUser.id),
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        avatar: newUser.avatar,
        ...trialInfo,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: error.message || 'Server error during registration' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await Store.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = generateToken(user);
    const trialInfo = calculateTrial(user);

    res.json({
      success: true,
      token,
      user: {
        id: String(user._id || user.id),
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        ...trialInfo,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: error.message || 'Server error during login' });
  }
});

// Get current user profile & trial status
router.get('/me', protect, async (req, res) => {
  try {
    const user = req.user;
    const trialInfo = calculateTrial(user);

    res.json({
      success: true,
      user: {
        id: String(user._id || user.id),
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        ...trialInfo,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve profile' });
  }
});

// Dev helper: simulate trial expiry (to test the 49/69 INR paywall)
router.post('/simulate-trial', protect, async (req, res) => {
  const { action } = req.body; // 'expire' | 'reset'
  if (action === 'expire') {
    await Store.expireUserTrial(req.user.email);
  } else {
    await Store.resetUserTrial(req.user.email);
  }

  const updatedUser = await Store.findUserByEmail(req.user.email);
  const trialInfo = calculateTrial(updatedUser);

  res.json({
    success: true,
    user: {
      id: String(updatedUser._id || updatedUser.id),
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
      avatar: updatedUser.avatar,
      ...trialInfo,
    },
  });
});

module.exports = router;
