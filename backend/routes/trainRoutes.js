const express = require('express');
const {
  searchTrains,
  getTrainDetails,
  getPopularRoutes,
  getStations,
  cleanupOldData
} = require('../configuration/controllers/trainController');
const { validateTrainSearch } = require('../middleware/validation');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/popular-routes', getPopularRoutes);
router.get('/stations', getStations);

// Protected routes
console.log('trainRoutes ma aavi');
router.get('/search', protect, validateTrainSearch, searchTrains);
router.get('/cleanup', protect, authorize('admin'), cleanupOldData);
router.get('/:trainNumber', protect, getTrainDetails);

module.exports = router;