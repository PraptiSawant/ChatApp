const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const authMiddleware = require('../middleware/auth'); // Verify your exact middleware path

router.post('/create', authMiddleware.authenticate, groupController.createGroup);
router.get('/my-groups', authMiddleware.authenticate, groupController.getUserGroups);
router.get('/:groupId/messages', authMiddleware.authenticate, groupController.getGroupMessages);

module.exports = router;
