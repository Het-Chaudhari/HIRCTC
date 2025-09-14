const express = require('express');
const {
  signup,
  login,
  getMe,
  updateProfile,
  changePassword,
  logout
} = require('../configuration/controllers/authController');
const {
  validateSignup,
  validateLogin
} = require('../middleware/validation');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/signup', validateSignup, signup);
router.post('/login', validateLogin, login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);
router.post('/logout', protect, logout);

module.exports = router;