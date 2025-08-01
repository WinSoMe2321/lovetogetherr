const express = require('express');
const socketIo = require('socket.io');
const http = require('http');
const path = require('path');
const multer = require('multer');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);
const upload = multer({ dest: 'public/uploads/' });

const ROOM_PASSWORD = 'lovetogether2321';
const ROOM_NAME = 'whatever cinema';

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Store active rooms and their states
const rooms = {};

io.on('connection', (socket) => {
    console.log('New user connected');

    socket.on('joinRoom', ({ password, username }) => {
        if (password !== ROOM_PASSWORD) {
            socket.emit('passwordError', 'Incorrect password');
            return;
        }

        socket.join('mainRoom');
        socket.emit('roomJoined', {
            roomName: ROOM_NAME,
            username
        });

        // Notify others in the room
        socket.to('mainRoom').emit('userJoined', username);

        // Send current video state to new user if available
        if (rooms['mainRoom'] && rooms['mainRoom'].videoState) {
            socket.emit('videoState', rooms['mainRoom'].videoState);
        }
    });

    socket.on('videoAction', (action) => {
        rooms['mainRoom'] = rooms['mainRoom'] || {};
        rooms['mainRoom'].videoState = action;
        socket.to('mainRoom').emit('videoAction', action);
    });

    socket.on('sendMessage', (message) => {
        socket.to('mainRoom').emit('newMessage', message);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected');
    });
});

// File upload endpoint
app.post('/upload', upload.single('movie'), (req, res) => {
    if (!req.file) {
        return res.status(400).send('No file uploaded.');
    }
    res.json({ filePath: `/uploads/${req.file.filename}` });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});