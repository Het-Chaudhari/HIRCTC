const express = require('express');
const {
  getPaymentCards,
  getPaymentCard,
  createPaymentCard,
  updatePaymentCard,
  deletePaymentCard,
  getCardForBooking,
  validateCard,
  getCardStats
} = require('../configuration/controllers/paymentCardController');
const { validatePaymentCard } = require('../middleware/validation');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes are protected
router.use(protect);

router.route('/')
  .get(getPaymentCards)
  .post(validatePaymentCard, createPaymentCard);

router.post('/validate', validateCard);
router.get('/stats', getCardStats);

router.route('/:id')
  .get(getPaymentCard)
  .put(updatePaymentCard)
  .delete(deletePaymentCard);

router.get('/:id/booking-details', getCardForBooking);

module.exports = router;