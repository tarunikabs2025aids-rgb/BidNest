const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/analytics', adminController.getPlatformAnalytics);
router.get('/users', adminController.listUsers);
router.patch('/users/:id/block', adminController.toggleBlockUser);
router.get('/verifications', adminController.listVerifications);
router.patch('/verifications/:id', adminController.verifyProvider);
router.get('/auctions', adminController.listAllAuctions);
router.patch('/auctions/:id/flag', adminController.flagAuction);
router.get('/audit-logs', adminController.getAuditLogs);
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);
router.get('/export', adminController.exportCsv);

module.exports = router;
