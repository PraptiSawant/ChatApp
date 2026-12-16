const Group = require('../models/group');
const GroupMember = require('../models/groupMember');
const Message = require('../models/message');
const User = require('../models/user');

// 1. Create a new group and add creator + selected members
exports.createGroup = async (req, res) => {
  try {
    const { name, memberIds = [] } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Group name is required' });
    }

    const group = await Group.create({
      name: name.trim(),
      createdBy: req.user.id,
    });

    // Creator becomes admin
    await GroupMember.create({
      groupId: group.id,
      userId: req.user.id,
      isAdmin: true,
    });

    // Add selected members
    const uniqueMembers = [...new Set(memberIds.map(Number))].filter((id) => id !== req.user.id);
    if (uniqueMembers.length > 0) {
      await GroupMember.bulkCreate(
        uniqueMembers.map((userId) => ({
          groupId: group.id,
          userId,
          isAdmin: false,
        }))
      );
    }

    return res.status(201).json({ success: true, data: group });
  } catch (error) {
    console.error('Error creating group:', error);
    return res.status(500).json({ message: 'Failed to create group' });
  }
};

// 2. Get all groups the logged-in user belongs to
exports.getUserGroups = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [{ model: Group, attributes: ['id', 'name', 'createdBy'] }],
    });

    return res.status(200).json({
      success: true,
      data: user?.Groups || [],
    });
  } catch (error) {
    console.error('Error fetching user groups:', error);
    return res.status(500).json({ message: 'Failed to load groups' });
  }
};

// 3. Get all messages for a specific group
exports.getGroupMessages = async (req, res) => {
  try {
    const { groupId } = req.params;

    const messages = await Message.findAll({
      where: { groupId},
      include: [{ model: User, as: 'Sender', attributes: ['id', 'name'] }],
      order: [['createdAt', 'ASC']],
    });

    return res.status(200).json({
      success: true,
      userId: req.user.id,
      data: messages,
    });
  } catch (error) {
    console.error('Error fetching group messages:', error);
    return res.status(500).json({ message: 'Failed to load group messages' });
  }
};
