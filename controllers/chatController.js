const Message = require('../models/message');
const User = require('../models/user');
const { uploadToS3 } = require('../services/s3Service');
const { Op } = require('sequelize');


exports.sendMessage = async (req, res) => {
  try {
    const { message, receiverId } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message cannot be empty' });
    }

    const newMessage = await Message.create({
      message: message.trim(),
      userId: req.user.id,
      receiverId: receiverId || null,
    });

    return res.status(201).json({
      success: true,
      data: newMessage,
    });
  } catch (error) {
    console.error('Error saving message:', error);
    return res.status(500).json({ message: 'Failed to send message' });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const { receiverId } = req.query;
    if (!receiverId) {
      return res.status(200).json({ success: true, userId: req.user.id, data: [] });
    }

    const senderId = req.user.id;

    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { userId: senderId, receiverId: receiverId },
          { userId: receiverId, receiverId: senderId },
        ],
      },
      attributes: ['id', 'message', 'mediaUrl', 'mediaType', 'userId', 'receiverId', 'createdAt'],
      order: [['createdAt', 'ASC']],
    });

    return res.status(200).json({
      success: true,
      userId: senderId,
      data: messages,
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    return res.status(500).json({ message: 'Failed to load messages' });
  }
};

exports.verifyEmail = async (req, res) => {
    try {
        const email = String(req.query.email || '').trim().toLowerCase();

        if (!email) {
            return res.status(400).json({ message: 'Email is required.' });
        }

        const user = await User.findOne({
            where: { email },
            attributes: ['id', 'name', 'email'],
        });

        if (!user) {
            return res.status(404).json({ message: 'No user found with this email.' });
        }

        return res.status(200).json({ success: true, user });
    } catch (error) {
        console.error('verifyEmail error:', error);
        return res.status(500).json({ message: 'Could not verify email.' });
    }
};

exports.sendMedia = async (req, res) => {
  try {
    const file = req.file;
    const { roomName, groupId, caption } = req.body;

    if (!file) {
      return res.status(400).json({ message: 'No media file uploaded' });
    }

    // 1. Upload buffer to S3 and get public URL
    const mediaUrl = await uploadToS3(file.buffer, file.originalname, file.mimetype);

    // 2. Save message record in MySQL
    const newMessage = await Message.create({
      message: caption?.trim() || null,
      mediaUrl,
      mediaType: file.mimetype,
      userId: req.user.id,
      groupId: groupId || null,
    });

    const payload = {
      id: newMessage.id,
      userId: req.user.id,
      senderName: req.user.name,
      message: newMessage.message,
      mediaUrl: newMessage.mediaUrl,
      mediaType: newMessage.mediaType,
      groupId: newMessage.groupId,
      createdAt: newMessage.createdAt,
    };

    // 3. Broadcast to the active room or group via Socket.IO
    const io = req.app.get('io');
    if (groupId) {
      io.to(`group_${groupId}`).emit('group-message', payload);
    } else if (roomName) {
      io.to(roomName).emit('new-message', payload);
    } else {
      io.emit('new-message', payload);
    }

    return res.status(201).json({ success: true, data: payload });
  } catch (error) {
    console.error('Error uploading media:', error);
    return res.status(500).json({ message: 'Failed to upload media' });
  }
};