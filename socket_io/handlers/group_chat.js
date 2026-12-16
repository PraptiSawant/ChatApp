const Message = require('../../models/message');

module.exports = (socket, io) => {
  socket.on('join-group', (groupId) => {
    if (!groupId) return;
    socket.join(`group_${groupId}`);
    console.log(`${socket.user.name} joined group_${groupId}`);
  });

  socket.on('group-message', async ({ groupId, message }) => {
    try {
      if (!groupId || !message || !message.trim()) return;

      console.log("groupId", groupId);
      const newMessage = await Message.create({
        message: message.trim(),
        userId: socket.user.id,
        groupId,
      });

      io.to(`group_${groupId}`).emit('group-message', {
        id: newMessage.id,
        groupId: Number(groupId),
        userId: socket.user.id,
        Sender: { id: socket.user.id, name: socket.user.name },
        message: newMessage.message,
        createdAt: newMessage.createdAt,
      });
    } catch (error) {
      console.error('Error saving/emitting group message:', error);
    }
  });
};
