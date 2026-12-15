const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const authMiddleware = require('../middleware/auth');
const path = require('path');
const multer = require('multer');


const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB limit
});

router.get('/messages', authMiddleware.authenticate, chatController.getMessages);
router.post('/send-message', authMiddleware.authenticate, chatController.sendMessage);
router.get('/verify-email', authMiddleware.authenticate, chatController.verifyEmail);
router.post('/send-media', authMiddleware.authenticate, upload.single('media'), chatController.sendMedia);
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'view', 'chat.html'));
});

module.exports = router;
