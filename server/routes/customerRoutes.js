const express = require('express');
const {
  listCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerDashboard
} = require('../controllers/customerController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/dashboard', authorize('CUSTOMER'), getCustomerDashboard);
router.get('/', authorize('ADMIN'), listCustomers);
router.post('/', authorize('ADMIN'), createCustomer);
router.get('/:id', authorize('ADMIN', 'CUSTOMER'), getCustomerById);
router.put('/:id', authorize('ADMIN'), updateCustomer);
router.delete('/:id', authorize('ADMIN'), deleteCustomer);

module.exports = router;
