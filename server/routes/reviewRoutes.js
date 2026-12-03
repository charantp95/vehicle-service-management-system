const express = require('express');
const { listPublicReviews, listReviews, createReview } = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/public', listPublicReviews);
router.get('/', protect, authorize('ADMIN', 'CUSTOMER', 'MECHANIC'), listReviews);
router.post('/', protect, authorize('CUSTOMER'), createReview);

module.exports = router;
