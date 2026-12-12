const User = require('./user');
const Message = require('./message');
const Group = require('./group');
const GroupMember = require('./groupMember');

User.hasMany(Message);
Message.belongsTo(User);

User.belongsToMany(Group, { through: GroupMember, foreignKey: 'userId' });
Group.belongsToMany(User, { through: GroupMember, foreignKey: 'groupId' });

Group.hasMany(Message);
Message.belongsTo(Group);