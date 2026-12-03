const express = require('express');
const { listVehicles, createVehicle, updateVehicle, deleteVehicle } = require('../controllers/vehicleController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'CUSTOMER', 'MECHANIC'), listVehicles);
router.post('/', authorize('ADMIN', 'CUSTOMER'), createVehicle);
router.put('/:id', authorize('ADMIN', 'CUSTOMER'), updateVehicle);
router.delete('/:id', authorize('ADMIN', 'CUSTOMER'), deleteVehicle);

module.exports = router;
