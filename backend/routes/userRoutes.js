const express = require('express');
const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getUserStats
} = require('../configuration/controllers/userController');
const { validatePassengerUser } = require('../middleware/validation');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes are protected
router.use(protect);

router.route('/')
  .get(getUsers)
  .post(validatePassengerUser, createUser);

router.get('/stats', getUserStats);

router.route('/:id')
  .get(getUser)
  .put(validatePassengerUser, updateUser)
  .delete(deleteUser);

module.exports = router;