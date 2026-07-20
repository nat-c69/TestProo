const express = require('express');

module.exports = function (db, checkLoggedIn) {
  const router = express.Router();

  router.get('/', checkLoggedIn, (req, res) => {
    res.render('chatbot', {
      page: 'chatbot',
      title: 'AI Assistant',
    });
  });

  // Process chat message
  router.post('/message', checkLoggedIn, async (req, res) => {
    const { message } = req.body;
    const username = req.session.username;

    if (!message || !message.trim()) {
      return res.json({ reply: 'Please type a message.' });
    }

    try {
      // Send to Rasa REST webhook 
      const rasaResponse = await fetch('http://localhost:5005/webhooks/rest/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: username, message }),
      });

      if (!rasaResponse.ok) throw new Error('Rasa server not reachable');

      const messages = await rasaResponse.json();
      const textReplies = messages
        .map(m => m.text)
        .filter(Boolean);

      const isFallbackReply = (text) => {
        const normalized = text.trim().toLowerCase();
        return normalized.startsWith("sorry, i didn't understand that")
          || normalized.startsWith("i didn't understand that");
      };

      const removeFallbackLines = (text) => text
        .split(/\r?\n/)
        .filter(line => !isFallbackReply(line))
        .join('\n')
        .trim();

      const cleanedReplies = textReplies
        .map(removeFallbackLines)
        .filter(Boolean);

      const replyParts = cleanedReplies.length
        ? cleanedReplies
        : textReplies;
      const reply = replyParts.join('\n');

      res.json({ reply: reply || "I didn't understand that. Type \"help\" for examples." });

    } catch (err) {
      console.error('Chatbot error:', err.message);
      if (err.message.includes('Rasa')) {
        return res.json({ reply: 'AI service is currently offline. Please ensure Rasa is running.' });
      }
      res.json({ reply: 'Error. AI service is currently offline.' });
    }
  });

  return router;
};
