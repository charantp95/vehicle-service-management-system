const express = require('express');
const { getAvailableSlots, listBookings, getBookingById, createBooking, updateBooking } = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/slots', getAvailableSlots);
router.get('/', authorize('ADMIN', 'CUSTOMER', 'MECHANIC'), listBookings);
router.get('/:id', authorize('ADMIN', 'CUSTOMER', 'MECHANIC'), getBookingById);
router.post('/', authorize('ADMIN', 'CUSTOMER'), createBooking);
router.put('/:id', authorize('ADMIN', 'CUSTOMER', 'MECHANIC'), updateBooking);

module.exports = router;
