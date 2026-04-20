const express = require('express');
const { Pool } = require('pg');
const router = express.Router();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres:root@localhost:5432/padhai_app_db'
});

// Flashcards
router.post('/flashcards', async (req, res) => {
  const { topic_id, title, cards } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO custom_flashcard_deck(topic_id, title, cards) VALUES($1, $2, $3) RETURNING *',
      [topic_id, title, JSON.stringify(cards)]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/flashcards/:topicId', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM custom_flashcard_deck WHERE topic_id = $1 ORDER BY created_at DESC',
      [req.params.topicId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mindmaps
router.post('/mindmaps', async (req, res) => {
  const { topic_id, title, nodes } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO custom_mindmap(topic_id, title, nodes) VALUES($1, $2, $3) RETURNING *',
      [topic_id, title, JSON.stringify(nodes)]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/mindmaps/:topicId', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM custom_mindmap WHERE topic_id = $1 ORDER BY created_at DESC',
      [req.params.topicId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Quizzes
router.post('/quizzes', async (req, res) => {
  const { topic_id, title, questions } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO custom_quiz(topic_id, title, questions) VALUES($1, $2, $3) RETURNING *',
      [topic_id, title, JSON.stringify(questions)]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/quizzes/:topicId', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM custom_quiz WHERE topic_id = $1 ORDER BY created_at DESC',
      [req.params.topicId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
