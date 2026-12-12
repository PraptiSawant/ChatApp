module.exports = (socket,io) => {
    socket.on('send-message', async (data) => {
        try {
            if (!data?.message || !data.message.trim()) return;

            io.emit('receive-message', data.message);
        } catch (error) {
            console.error('Socket send-message error:', error);
        }
    });

    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.user.name} (ID: ${socket.user.id})`);
    });
}