const express = require('express');
const db = require('./utils/db-connection');
const path = require('path');
const userRouter = require('./routes/user');
const chatRouter = require('./routes/chatRoutes');
const aiRouter = require('./routes/aiRoutes');
const http = require('http');
const SocketIO = require('./socket_io');
const { startArchiveCron } = require('./jobs/archiveMessagesJob');
const groupRouter = require('./routes/groupRoutes');


require('./models');

const app = express();
const server = http.createServer(app);

const io = SocketIO(server);

app.set('io', io);

app.use(express.json());
app.use(express.static('public'));

app.use('/user', userRouter);
app.use('/chat', chatRouter);
app.use('/ai', aiRouter);
app.use('/group', groupRouter);

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, "view", 'login.html'));
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, "view", 'signup.html'));
});


db.sync().then(() => {
    startArchiveCron();
    server.listen(3000, () => {
        console.log('Server is running on http://localhost:3000');
    })
}).catch((err) => {
    console.log(err);
});