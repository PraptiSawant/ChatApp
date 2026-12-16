const { DataTypes } = require('sequelize');
const sequelize = require('../utils/db-connection');

const archivedChat = sequelize.define('ArchivedChat', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true,
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: true, // Nullable when sending a file without caption
    },
    mediaUrl: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    mediaType: {
        type: DataTypes.STRING, // e.g., 'image/png', 'video/mp4', 'application/pdf'
        allowNull: true,
    },
    originalCreatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
    }
});

module.exports = archivedChat;
