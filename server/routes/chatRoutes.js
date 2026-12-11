const express = require('express');
const chatController = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/conversations', protect, chatController.listConversations);
router.post('/conversations', protect, chatController.getOrCreateConversation);
router.get('/conversations/:id/messages', protect, chatController.getMessages);
router.post('/conversations/:id/messages', protect, chatController.sendMessage);

module.exports = router;
