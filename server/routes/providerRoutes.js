const express = require('express');
const providerController = require('../controllers/providerController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/', providerController.listProviders);
router.get('/me', protect, authorize('provider'), providerController.getMyProviderProfile);
router.put('/me', protect, authorize('provider'), providerController.updateMyProviderProfile);
router.post(
  '/me/portfolio',
  protect,
  authorize('provider'),
  upload.array('images', 5),
  providerController.uploadPortfolioImages
);
router.get('/:id', providerController.getProviderById);

module.exports = router;
