

module.exports = (socket,io) => {
    socket.on('join-room', (roomName) => {
        socket.join(roomName);
    });

    socket.on('new-message',({message, roomName}) => {
        console.log("user", socket.user.name, "said:", message);

        io.to(roomName).emit("new-message", {name:socket.user.name, message});
    })
}