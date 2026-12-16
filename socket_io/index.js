const { Server } = require('socket.io');
const socketAuth = require('./middleware');
const registerChatHandlers = require('./handlers/chat');
const registerPersonalChat = require('./handlers/personal_chat');
const registerGroupChat = require('./handlers/group_chat');

module.exports = (server) => {
    const io = new Server(server, {
        cors: {
            origin:
                process.env.NODE_ENV == 'production' ? false : ['http://localhost:3000', 'http://localhost:5500'],
        },
    });

    socketAuth(io);

    io.on('connection', (socket) => {
        registerChatHandlers(socket,io);
        registerPersonalChat(socket, io);
        registerGroupChat(socket,io);
    });

    return io;
}