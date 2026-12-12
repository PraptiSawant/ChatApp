const { DataTypes } = require('sequelize');
const db = require('../utils/db-connection');

const GroupMember = db.define('GroupMember', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true,
  },
  isAdmin: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
});

module.exports = GroupMember;
