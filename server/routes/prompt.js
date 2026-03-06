const express = require('express');
const axios = require('axios');
const router = express.Router();

const AI = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// ── Send a message ────────────────────────────────────────────────────────────

router.post('/prompt', async (req, res) => {
  try {
    const { prompt, thread_id } = req.body; // history array is gone — SQLite handles it now

    if (!prompt || typeof prompt !== 'string' || prompt.trim() === '') {
      return res.status(400).json({ error: 'Prompt is required and must be a non-empty string.' });
    }

    const aiRes = await axios.post(`${AI}/process`, {
      prompt: prompt.trim(),
      thread_id: thread_id || null, // null = Python will create a new thread
    });

    res.json({
      response: aiRes.data.response,
      thread_id: aiRes.data.thread_id, // pass back to React so it can track the thread
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error processing prompt:', error.message);

    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        error: '⚠️ AI service is offline. Make sure to run: uvicorn main:app --reload --port 8000',
      });
    }

    if (error.response) {
      return res.status(error.response.status).json({
        error: error.response.data?.detail || 'AI service returned an error.',
      });
    }

    res.status(500).json({ error: 'Internal server error. Please try again.' });
  }
});

// ── Get all threads ───────────────────────────────────────────────────────────

router.get('/threads', async (req, res) => {
  try {
    const aiRes = await axios.get(`${AI}/threads`);
    res.json(aiRes.data); // { threads: [...] }
  } catch (error) {
    res.status(500).json({ error: 'Could not fetch threads.' });
  }
});

// ── Get history for a specific thread ────────────────────────────────────────

router.get('/threads/:thread_id', async (req, res) => {
  try {
    const aiRes = await axios.get(`${AI}/threads/${req.params.thread_id}`);
    res.json(aiRes.data); // { thread_id, messages: [{ role, content }] }
  } catch (error) {
    res.status(500).json({ error: 'Could not load conversation.' });
  }
});

// ── Delete a thread ───────────────────────────────────────────────────────────

router.delete('/threads/:thread_id', async (req, res) => {
  try {
    const aiRes = await axios.delete(`${AI}/threads/${req.params.thread_id}`);
    res.json(aiRes.data); // { deleted: thread_id }
  } catch (error) {
    res.status(500).json({ error: 'Could not delete thread.' });
  }
});

module.exports = router;