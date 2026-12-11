const express = require('express');
const questionController = require('../controllers/questionController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/requirement/:requirementId', protect, questionController.askQuestion);
router.patch('/:questionId/answer', protect, questionController.answerQuestion);

module.exports = router;
