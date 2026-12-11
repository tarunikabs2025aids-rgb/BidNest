const express = require('express');
const bidController = require('../controllers/bidController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/my', protect, authorize('provider'), bidController.getMyBids);
router.post(
  '/requirement/:requirementId',
  protect,
  authorize('provider'),
  upload.array('attachments', 5),
  bidController.placeOrReviseBid
);
router.patch('/:bidId/shortlist', protect, authorize('customer'), bidController.shortlistBid);
router.post('/:bidId/award', protect, authorize('customer'), bidController.awardBid);

module.exports = router;
