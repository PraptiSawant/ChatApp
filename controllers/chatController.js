const Message = require('../models/message');
const User = require('../models/user');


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

        console.log("reached controller");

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