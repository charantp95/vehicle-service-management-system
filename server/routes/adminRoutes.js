const express = require('express');
const {
  getDashboardAnalytics,
  listUsers,
  createUser,
  toggleUserStatus,
  getNotifications
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/notifications', getNotifications);
router.get('/dashboard', authorize('ADMIN'), getDashboardAnalytics);
router.get('/users', authorize('ADMIN'), listUsers);
router.post('/users', authorize('ADMIN'), createUser);
router.patch('/users/:id/toggle', authorize('ADMIN'), toggleUserStatus);

module.exports = router;
