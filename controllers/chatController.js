const Message = require('../models/message');

exports.sendMessage = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message cannot be empty' });
    }

    const newMessage = await Message.create({
      message: message.trim(),
      userId: req.user.id,
    });

    const wss = req.app.get('wss');
    const payload = JSON.stringify({
      type: 'NEW_MESSAGE',
      data: newMessage,
    });

    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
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
    const messages = await Message.findAll({
      attributes: ['id', 'message', 'userId', 'createdAt'],
      order: [['createdAt', 'ASC']],
    });

    return res.status(200).json({
      success: true,
      userId: req.user.id, 
      data: messages,
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    return res.status(500).json({ message: 'Failed to load messages' });
  }
};
