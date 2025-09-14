

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

// Import database connection
const connectDB = require('./config/database');

// Import routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const paymentCardRoutes = require('./routes/paymentCardRoutes');
const trainRoutes = require('./routes/trainRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const agentRoutes = require('./routes/agentRoutes'); // New AI Agent routes

// Import middleware
const rateLimiter = require('./middleware/rateLimiter');

// Import services
const { BookingService } = require('./services/bookingService');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Initialize booking service
const bookingService = new BookingService();

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      process.env.FRONTEND_URL,
      'http://localhost:3000',
      'http://127.0.0.1:3000'
    ];
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
// This tells Express: “accept form data”
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Rate limiting (conditionally applied based on environment)
if (process.env.NODE_ENV === 'production') {
  app.use(rateLimiter);
} else {
  console.log('Rate limiting disabled for development');
}

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Serve static files from uploads directory
app.use('/uploads', express.static(uploadsDir));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    version: '1.0.0'
  });
});

// API status endpoint
app.get('/api/status', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'IRCTC Auto Booking API is operational',
    services: {
      database: 'Connected',
      booking: 'Available',
      automation: 'Ready',
      aiAgent: 'Active' // Add AI Agent status
    },
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/payment-cards', paymentCardRoutes);
console.log('server ma aavi');
app.use('/api/trains', trainRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/agent', agentRoutes); // Add AI Agent routes

// Legacy booking endpoint (for your existing automation system)
app.post('/api/book-ticket', async (req, res) => {
  const bookingId = `booking_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  try {
    console.log(`Starting legacy booking process: ${bookingId}`);
    
    const result = await bookingService.bookTicket({
      ...req.body,
      bookingId
    });

    res.status(200).json({
      success: true,
      bookingId,
      message: 'Ticket booking initiated successfully',
      data: result
    });
  } catch (error) {
    console.error(`Legacy booking failed for ${bookingId}:`, error.message);
    
    res.status(500).json({
      success: false,
      bookingId,
      message: 'Booking failed',
      error: error.message
    });
  }
});

// Legacy booking status endpoint
app.get('/api/booking-status/:bookingId', async (req, res) => {
  try {
    const status = await bookingService.getBookingStatusFromDB(req.params.bookingId);
    res.json({ success: true, status });
  } catch (error) {
    res.status(404).json({ success: false, message: error.message });
  }
});

// 404 handler for API routes
app.all('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    availableRoutes: [
      'GET /api/status',
      'POST /api/auth/login',
      'POST /api/auth/signup',
      'GET /api/trains/search',
      'POST /api/bookings',
      'GET /api/bookings',
      'POST /api/agent/chat',
      'GET /api/agent/history',
      'GET /api/agent/status'
    ]
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Global error handler:', error);
  
  let statusCode = 500;
  let message = 'Internal Server Error';
  
  // Handle specific error types
  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error';
  } else if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid ID format';
  } else if (error.code === 11000) {
    statusCode = 400;
    message = 'Duplicate field value';
  } else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }
  
  res.status(statusCode).json({
    success: false,
    message: process.env.NODE_ENV === 'development' ? error.message : message,
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
});

// Graceful shutdown handlers
const gracefulShutdown = async (signal) => {
  console.log(`\n${signal} received. Starting graceful shutdown...`);
  
  try {
    // Cleanup booking service
    await bookingService.cleanup();
    
    // Close database connection
    const mongoose = require('mongoose');
    await mongoose.connection.close();
    
    console.log('Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    console.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown('UNHANDLED_REJECTION');
});

// Periodic cleanup task (runs every hour)
setInterval(async () => {
  try {
    await bookingService.cleanupOldStatuses();
    console.log('Periodic cleanup completed');
  } catch (error) {
    console.error('Periodic cleanup error:', error);
  }
}, 60 * 60 * 1000); // 1 hour

// Start server
const server = app.listen(PORT, () => {
  console.log('=================================');
  console.log(`🚀 IRCTC Auto Booking Server`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Server running on port ${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
  console.log(`🎯 API base URL: http://localhost:${PORT}/api`);
  console.log(`🤖 AI Agent: http://localhost:${PORT}/api/agent`);
  console.log('=================================');
});

// Export app for testing
module.exports = app;