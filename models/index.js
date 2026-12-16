const User = require('./user');
const Message = require('./message');
const ArchivedChat = require('./archivedChat');
const Group = require('./group');
const GroupMember = require('./groupMember');

User.hasMany(Message, { foreignKey: 'userId', as: 'SentMessages' });
Message.belongsTo(User, { foreignKey: 'userId', as: 'Sender' });

User.hasMany(Message, { foreignKey: 'receiverId', as: 'ReceivedMessages' });
Message.belongsTo(User, { foreignKey: 'receiverId', as: 'Receiver' });

User.hasMany(ArchivedChat, { foreignKey: 'userId', as: 'ArchivedSentMessages' });
ArchivedChat.belongsTo(User, { foreignKey: 'userId', as: 'Sender' });

User.hasMany(ArchivedChat, { foreignKey: 'receiverId', as: 'ArchivedReceivedMessages' });
ArchivedChat.belongsTo(User, { foreignKey: 'receiverId', as: 'Receiver' });

User.belongsToMany(Group, { through: GroupMember, foreignKey: 'userId' });
Group.belongsToMany(User, { through: GroupMember, foreignKey: 'groupId' });

Group.hasMany(Message , {foreignKey:'groupId'});
Message.belongsTo(Group, {foreignKey:'groupId'});

Group.hasMany(ArchivedChat, {foreignKey:'groupId'});
ArchivedChat.belongsTo(Group, {foreignKey:'groupId'});