const express = require('express');
const db = require('./utils/db-connection');
const path = require('path');
const userRouter = require('./routes/user');
const chatRouter = require('./routes/chatRoutes');
const http = require('http');
const { WebSocketServer } = require('ws');

require('./models');

const app = express();
const server = http.createServer(app);

const wss = new WebSocketServer({ server });
app.set('wss', wss);
wss.on('connection', (ws) => {
  console.log('Client connected via WebSocket');

  ws.on('close', () => {
    console.log('Client disconnected');
  });
});

app.use(express.json());
app.use(express.static('public'));

app.use('/user', userRouter);
app.use('/chat', chatRouter);

app.get('/login', (req,res) => {
    res.sendFile(path.join(__dirname, "view", 'login.html'));
});

app.get('/', (req,res) => {
    res.sendFile(path.join(__dirname, "view", 'signup.html'));
});


db.sync().then(() => {
    server.listen(3000, () => {
        console.log('Server is running on http://localhost:3000');
    })
}).catch((err) => {
    console.log(err);
});