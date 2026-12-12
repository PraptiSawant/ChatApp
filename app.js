const express = require('express');
const db = require('./utils/db-connection');
const path = require('path');
const userRouter = require('./routes/user');
const chatRouter = require('./routes/chatRoutes');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/user');

require('./models');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.set('io', io);

io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token;

        if (!token) {
            return next(new Error('Authentication error: Token missing'));
        }
        console.log("Reached middleware",token);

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
})

io.on('connection', (socket) => {
    console.log(`Authenticated user connected: ${socket.user.name} (ID: ${socket.user.id})`);
});

app.use(express.json());
app.use(express.static('public'));

app.use('/user', userRouter);
app.use('/chat', chatRouter);

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, "view", 'login.html'));
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, "view", 'signup.html'));
});


db.sync().then(() => {
    server.listen(3000, () => {
        console.log('Server is running on http://localhost:3000');
    })
}).catch((err) => {
    console.log(err);
});