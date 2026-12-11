const express = require('express');
const disputeController = require('../controllers/disputeController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, disputeController.listMyDisputes);
router.post('/', protect, disputeController.createDispute);
router.patch('/:id', protect, authorize('admin'), disputeController.resolveDispute);

module.exports = router;
