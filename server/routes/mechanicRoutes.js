const express = require('express');
const {
  listMechanics,
  createMechanic,
  updateMechanic,
  deleteMechanic,
  getMechanicDashboard,
  claimUnassignedJob,
  saveJobWorklog
} = require('../controllers/mechanicController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/dashboard', authorize('MECHANIC'), getMechanicDashboard);
router.post('/jobs/:bookingId/claim', authorize('MECHANIC'), claimUnassignedJob);
router.put('/jobs/:bookingId/worklog', authorize('MECHANIC', 'ADMIN'), saveJobWorklog);
router.get('/', authorize('ADMIN', 'MECHANIC'), listMechanics);
router.post('/', authorize('ADMIN'), createMechanic);
router.put('/:id', authorize('ADMIN'), updateMechanic);
router.delete('/:id', authorize('ADMIN'), deleteMechanic);

module.exports = router;
