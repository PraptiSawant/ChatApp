const express = require('express');
const db = require('./utils/db-connection');
const path = require('path');
const userRouter = require('./routes/user');

const app = express();

app.use(express.json());
app.use(express.static('public'));

app.use('/user', userRouter);

app.get('/chat', (req, res) => {
  res.sendFile(path.join(__dirname, 'view', 'chat.html'));
});

app.get('/login', (req,res) => {
    res.sendFile(path.join(__dirname, "view", 'login.html'));
});

app.get('/', (req,res) => {
    res.sendFile(path.join(__dirname, "view", 'signup.html'));
});


db.sync().then(() => {
    app.listen(3000, () => {
        console.log('Server is running on http://localhost:3000');
    })
}).catch((err) => {
    console.log(err);
});