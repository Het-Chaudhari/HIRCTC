
const express = require('express');
const {
  createBooking,
  getBookings,
  getBooking,
  getBookingStatus,
  downloadTicket,
  cancelBooking,
  getBookingStats
} = require('../configuration/controllers/bookingController');
const { validateBooking, validateBookingRequest } = require('../middleware/validation');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes are protected
router.use(protect);

router.route('/')
  .get(getBookings)
  .post(validateBooking, createBooking);

// Legacy route for your existing booking system
router.post('/book-ticket', validateBookingRequest, createBooking);

router.get('/stats', getBookingStats);

router.route('/:id')
  .get(getBooking);

router.get('/:id/download', downloadTicket);
router.put('/:id/cancel', cancelBooking);
router.get('/:bookingId/status', getBookingStatus);

module.exports = router;