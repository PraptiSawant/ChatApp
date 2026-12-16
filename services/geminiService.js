const { GoogleGenAI } = require('@google/genai');

// Automatically reads process.env.GEMINI_API_KEY
const ai = new GoogleGenAI();

/**
 * 1. Predictive Typing: Suggests 3 next words/short phrases based on current draft + user style
 */
exports.getPredictiveCompletions = async (currentText, recentUserMessages = []) => {
  const styleContext = recentUserMessages.length
    ? `Here are examples of how this user normally texts (match their tone, capitalization, and emoji habits): ${JSON.stringify(recentUserMessages)}`
    : 'Keep the tone natural, friendly, and conversational.';

  const prompt = `
You are an autocomplete engine for a chat app.
${styleContext}

The user is currently typing: "${currentText}"

Suggest 3 short continuations (1 to 4 words each) that naturally complete or follow their current text.
Return ONLY a valid JSON array of 3 strings. Example: ["5 pm", "the office", "tomorrow"]
`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      temperature: 0.4,
    },
  });

  return JSON.parse(response.text);
};

/**
 * 2. Smart Replies: Suggests 3 quick responses to an incoming message adapted to user's style
 */
exports.getSmartReplies = async (incomingMessage, recentUserMessages = []) => {
  const styleContext = recentUserMessages.length
    ? `Adapt your replies to match this user's personal texting style (casual/formal, punctuation, emoji usage): ${JSON.stringify(recentUserMessages)}`
    : 'Keep the replies concise, polite, and conversational.';

  const prompt = `
You are a smart-reply assistant for a chat app.
${styleContext}

Another user just sent this message: "${incomingMessage}"

Generate 3 distinct, short reply options (under 8 words each) covering different likely intents (e.g., affirmative, negative/alternative, follow-up).
Return ONLY a valid JSON array of 3 strings. Example: ["Yes, I’ll be there.", "Running late, will join soon.", "Can we reschedule?"]
`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      temperature: 0.6,
    },
  });

  return JSON.parse(response.text);
};
