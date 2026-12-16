const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const authMiddleware = require('../middleware/auth');

router.post('/predict', authMiddleware.authenticate, aiController.predictText);
router.post('/smart-replies', authMiddleware.authenticate, aiController.smartReply);

module.exports = router;
