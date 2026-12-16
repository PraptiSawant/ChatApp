const Message = require('../models/message');
const { getPredictiveCompletions, getSmartReplies } = require('../services/geminiService');

// Helper: Fetch last 5 messages sent by the current user for tone personalization
const getUserStyleSamples = async (userId) => {
  const pastMessages = await Message.findAll({
    where: { userId },
    attributes: ['message'],
    order: [['createdAt', 'DESC']],
    limit: 5,
  });

  return pastMessages.map((m) => m.message).filter(Boolean);
};

exports.predictText = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim().length < 2) {
      return res.status(200).json({ suggestions: [] });
    }

    const styleSamples = await getUserStyleSamples(req.user.id);
    const suggestions = await getPredictiveCompletions(text, styleSamples);

    return res.status(200).json({ suggestions });
  } catch (error) {
    console.error('Gemini predictText error:', error.message);
    return res.status(200).json({ suggestions: [] }); // Fail gracefully so typing never breaks
  }
};

exports.smartReply = async (req, res) => {
  try {
    const { incomingMessage } = req.body;
    if (!incomingMessage || !incomingMessage.trim()) {
      return res.status(200).json({ replies: [] });
    }

    const styleSamples = await getUserStyleSamples(req.user.id);
    const replies = await getSmartReplies(incomingMessage, styleSamples);

    return res.status(200).json({ replies });
  } catch (error) {
    console.error('Gemini smartReply error:', error.message);
    return res.status(200).json({ replies: [] });
  }
};
