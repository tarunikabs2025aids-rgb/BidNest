const express = require('express');
const reviewController = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/order/:orderId', protect, reviewController.createReview);

module.exports = router;
