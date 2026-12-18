const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { Store } = require('../models/store');

let ephemeralDevSecret = null;
let warnedMissingSecret = false;

function getJwtSecret() {
  const envSecret = (process.env.JWT_SECRET || '').trim();
  if (envSecret && envSecret !== 'your_jwt_secret_key') {
    return envSecret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be configured in production environment.');
  }
  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn(
      '[Auth] JWT_SECRET is not set in backend/.env; generated an ephemeral development secret for this session.'
    );
  }
  return ephemeralDevSecret;
}

const JWT_SECRET = getJwtSecret();

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      code: 'NO_TOKEN',
      message: 'Not authorized, no token provided',
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token || token === 'undefined' || token === 'null') {
    return res.status(401).json({
      success: false,
      code: 'INVALID_TOKEN',
      message: 'Not authorized, invalid token. Please log in again.',
    });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const userId = decoded?.id ? String(decoded.id) : null;
    const userEmail = decoded?.email ? String(decoded.email).toLowerCase() : null;

    if (!userId && !userEmail) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_TOKEN',
        message: 'Not authorized, invalid token payload',
      });
    }

    const user =
      (userId ? await Store.findUserById(userId) : null) ||
      (userEmail ? await Store.findUserByEmail(userEmail) : null);

    if (!user) {
      return res.status(401).json({
        success: false,
        code: 'USER_NOT_FOUND',
        message: 'Not authorized, user not found. Please log in again.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        code: 'TOKEN_EXPIRED',
        message: 'Not authorized, token expired. Please log in again.',
      });
    }
    return res.status(401).json({
      success: false,
      code: 'INVALID_TOKEN',
      message: 'Not authorized, invalid token. Please log in again.',
    });
  }
};

module.exports = { protect, JWT_SECRET, getJwtSecret };
