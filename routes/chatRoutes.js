const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const authMiddleware = require('../middleware/auth');
const path = require('path');

router.get('/messages', authMiddleware.authenticate, chatController.getMessages);
router.post('/send-message', authMiddleware.authenticate, chatController.sendMessage);
router.get('/verify-email', authMiddleware.authenticate, chatController.verifyEmail);
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'view', 'chat.html'));
});

module.exports = router;
