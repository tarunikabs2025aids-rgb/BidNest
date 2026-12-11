const express = require('express');
const orderController = require('../controllers/orderController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, orderController.listOrders);
router.get('/transactions/my', protect, orderController.getMyTransactions);
router.get('/:id', protect, orderController.getOrderById);
router.patch('/:id/start', protect, orderController.startWork);
router.patch('/:id/milestones/:milestoneId', protect, orderController.updateMilestone);
router.post('/:id/escrow/pay', protect, orderController.payEscrow);
router.post('/:id/escrow/release', protect, orderController.releaseEscrow);

module.exports = router;
