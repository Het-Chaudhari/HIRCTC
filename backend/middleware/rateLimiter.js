

const rateLimit = require('express-rate-limit');

// General rate limiter for all routes
const generalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.',
    retryAfter: Math.ceil((parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000) / 1000)
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  // Custom key generator (can be used to rate limit by user instead of IP)
  keyGenerator: (req) => {
    // If user is authenticated, use user ID, otherwise use IP
    return req.user?.id || req.ip;
  },
  // Skip certain routes
  skip: (req) => {
    // Skip rate limiting for health checks and in development
    return req.path === '/health' || req.path === '/api/status' || process.env.NODE_ENV === 'development';
  }
});

// More lenient auth limiter for development
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 50 : 5, // 50 in dev, 5 in production
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again after 15 minutes.',
    retryAfter: 900 // 15 minutes in seconds
  },
  standardHeaders: true,
  legacyHeaders: false
});

//  booking limiter
const bookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: process.env.NODE_ENV === 'development' ? 100 : 10, // 100 in dev, 10 in production
  message: {
    success: false,
    message: 'Too many booking attempts, please try again after an hour.',
    retryAfter: 3600 // 1 hour in seconds
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Always use user ID for booking rate limiting
    return req.user?.id || req.ip;
  }
});

// Train search rate limiter
const searchLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 20, // limit each user to 20 searches per 5 minutes
  message: {
    success: false,
    message: 'Too many search requests, please try again in a few minutes.',
    retryAfter: 300 // 5 minutes in seconds
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = generalLimiter;
module.exports.authLimiter = authLimiter;
module.exports.bookingLimiter = bookingLimiter;
module.exports.searchLimiter = searchLimiter;