const express = require('express');
const analyticsController = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/public', analyticsController.getPublicStats);
router.get('/customer', protect, authorize('customer'), analyticsController.getCustomerDashboard);
router.get('/provider', protect, authorize('provider'), analyticsController.getProviderDashboard);

module.exports = router;
