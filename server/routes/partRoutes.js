const express = require('express');
const { listParts, createPart, updatePart, deletePart } = require('../controllers/sparePartController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'MECHANIC'), listParts);
router.post('/', authorize('ADMIN'), createPart);
router.put('/:id', authorize('ADMIN'), updatePart);
router.delete('/:id', authorize('ADMIN'), deletePart);

module.exports = router;
