const express = require('express');
const { listInvoices, getInvoiceById, createInvoice, updateInvoice } = require('../controllers/invoiceController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'CUSTOMER'), listInvoices);
router.get('/:id', authorize('ADMIN', 'CUSTOMER'), getInvoiceById);
router.post('/', authorize('ADMIN'), createInvoice);
router.put('/:id', authorize('ADMIN'), updateInvoice);

module.exports = router;
