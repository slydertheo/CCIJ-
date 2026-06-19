'use strict';

const express  = require('express');
const { runAgentChat, runAdminChat, synthesize } = require('../services/aiService');
const requireAuth = require('../middleware/auth');

const router = express.Router();

const EMAIL_RE = /\b[\w.+%-]+@[\w-]+\.[a-z]{2,}\b/i;

/* â”€â”€â”€ POST /api/ai/chat â”€â”€â”€ */
router.post('/chat', async (req, res) => {
  if (!process.env.ANTHROPIC_API_KEY)
    return res.status(503).json({ error: 'ANTHROPIC_API_KEY non configurÃ©e.' });

  const { messages, client_email: rawClientEmail } = req.body;
  if (!Array.isArray(messages) || !messages.length)
    return res.status(400).json({ error: 'messages requis.' });

  let client_email = typeof rawClientEmail === 'string' && EMAIL_RE.test(rawClientEmail)
    ? rawClientEmail.toLowerCase().trim() : null;
  if (!client_email) {
    for (const m of [...messages].reverse()) {
      const match = String(m.content).match(EMAIL_RE);
      if (match) { client_email = match[0].toLowerCase(); break; }
    }
  }

  const history = messages.slice(-20).map(m => ({
    role: m.role === 'user' ? 'user' : 'assistant',
    content: String(m.content).slice(0, 2000),
  }));

  try {
    const reply = await runAgentChat(history, { client_email });
    res.json({ reply });
  } catch (err) {
    console.error('AI chat error:', err);
    res.status(500).json({ error: err.message });
  }
});

/* â”€â”€â”€ POST /api/ai/speak â”€â”€â”€ */
router.post('/speak', async (req, res) => {
  if (!process.env.ELEVENLABS_API_KEY)
    return res.status(503).json({ error: 'ELEVENLABS_API_KEY non configurÃ©e.' });

  const { text } = req.body;
  if (!text || typeof text !== 'string')
    return res.status(400).json({ error: 'text requis.' });

  try {
    const audio = await synthesize(text);
    res.set('Content-Type', 'audio/mpeg');
    for await (const chunk of audio) res.write(chunk);
    res.end();
  } catch (err) {
    console.error('ElevenLabs error:', err.message);
    res.status(502).json({ error: 'SynthÃ¨se vocale indisponible.' });
  }
});

/* â”€â”€â”€ POST /api/ai/admin-chat â”€â”€â”€ */
router.post('/admin-chat', async (req, res) => {
  const { messages } = req.body;
  if (!Array.isArray(messages) || !messages.length)
    return res.status(400).json({ error: 'messages requis' });

  try {
    const reply = await runAdminChat(messages);
    res.json({ reply });
  } catch (err) {
    console.error('Admin AI error:', err.message);
    res.status(502).json({ error: 'IA indisponible.' });
  }
});

module.exports = router;

