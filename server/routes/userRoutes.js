const express = require('express');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.put('/profile', protect, upload.single('avatar'), userController.updateProfile);
router.post('/avatar', protect, upload.single('avatar'), userController.uploadAvatar);

module.exports = router;
