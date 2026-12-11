const express = require('express');
const requirementController = require('../controllers/requirementController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/', optionalAuth, requirementController.listRequirements);
router.get('/my', protect, authorize('customer'), requirementController.getMyRequirements);
router.get('/watchlist', protect, requirementController.getMyWatchlist);
router.post(
  '/',
  protect,
  authorize('customer'),
  upload.array('attachments', 5),
  requirementController.createRequirement
);
router.get('/:id', optionalAuth, requirementController.getRequirementById);
router.put('/:id', protect, requirementController.updateRequirement);
router.delete('/:id', protect, requirementController.cancelRequirement);
router.post('/:id/watchlist', protect, requirementController.toggleWatchlist);

module.exports = router;
