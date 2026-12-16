const express = require('express');
const {
  getPaymentSettings,
  updatePaymentSettings,
  listPayments,
  recordPayment,
  confirmPendingPayment
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/settings', authorize('ADMIN', 'CUSTOMER'), getPaymentSettings);
router.put('/settings', authorize('ADMIN'), updatePaymentSettings);
router.get('/', authorize('ADMIN', 'CUSTOMER'), listPayments);
router.post('/', authorize('ADMIN', 'CUSTOMER'), recordPayment);
router.patch('/:id/confirm', authorize('ADMIN'), confirmPendingPayment);

module.exports = router;
