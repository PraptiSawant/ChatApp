const { CronJob } = require('cron');
const { Op } = require('sequelize');
const db = require('../utils/db-connection');
const Message = require('../models/message');
const ArchivedChat = require('../models/archivedChat');

const archiveOldMessages = async () => {
  const t = await db.transaction();

  try {
    // 1. Cutoff time: 24 hours (1 day) ago
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // 2. Fetch all messages older than 1 day
    const oldMessages = await Message.findAll({
      where: {
        createdAt: { [Op.lt]: oneDayAgo },
      },
      transaction: t,
    });

    if (oldMessages.length === 0) {
      await t.commit();
      console.log('[Cron] No messages older than 1 day to archive.');
      return;
    }

    // 3. Map records for bulk insertion into ArchivedChats
    const recordsToArchive = oldMessages.map((msg) => ({
      message: msg.message,
      mediaUrl: msg.mediaUrl,
      mediaType: msg.mediaType,
      userId: msg.userId,
      groupId: msg.groupId,
      originalCreatedAt: msg.createdAt,
    }));

    // 4. Insert into ArchivedChats and delete from Messages inside the same transaction
    await ArchivedChat.bulkCreate(recordsToArchive, { transaction: t });

    await Message.destroy({
      where: {
        createdAt: { [Op.lt]: oneDayAgo },
      },
      transaction: t,
    });

    await t.commit();
    console.log(`[Cron] Successfully archived and deleted ${oldMessages.length} old messages.`);
  } catch (error) {
    await t.rollback();
    console.error('[Cron] Failed to archive messages, rolled back:', error);
  }
};

// Schedule to run every night at 2:00 AM IST
const startArchiveCron = () => {
  const job = new CronJob(
    '0 2 * * *',
    () => {
      console.log('[Cron] Running nightly chat archive job...');
      archiveOldMessages();
    },
    null,
    true,
    'Asia/Kolkata'
  );

  return job;
};

module.exports = { startArchiveCron, archiveOldMessages };
