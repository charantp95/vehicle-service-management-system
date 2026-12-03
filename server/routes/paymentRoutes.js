const express = require('express');
const { listPayments, recordPayment } = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'CUSTOMER'), listPayments);
router.post('/', authorize('ADMIN', 'CUSTOMER'), recordPayment);

module.exports = router;
