const jwt = require('jsonwebtoken');
const User = require('../models/user');

module.exports = (io) => {
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;

            if (!token) {
                return next(new Error('Authentication error: Token missing'));
            }
            console.log("Reached middleware", token);

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            console.log(decoded);
            const user = await User.findByPk(decoded.id);
            if (!user) {
                return next(new Error('Authentication error: User not found'));
            }
            socket.user = user;
            next();
        } catch (error) {
            console.error('Socket auth failed:', error.message);
            return next(new Error('Authentication error: Invalid token'));
        }
    });
}