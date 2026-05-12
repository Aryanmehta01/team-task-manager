const express = require('express');
const { getDB } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// GET /api/users/search?q=email - search users by email (for adding to projects)
router.get('/search', (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 2) return res.json([]);

  const db = getDB();
  const users = db.prepare(`
    SELECT id, name, email, avatar_color FROM users
    WHERE (email LIKE ? OR name LIKE ?) AND id != ?
    LIMIT 10
  `).all(`%${q}%`, `%${q}%`, req.user.id);

  res.json(users);
});

// GET /api/users/:id
router.get('/:id', (req, res) => {
  const db = getDB();
  const user = db.prepare('SELECT id, name, email, avatar_color, created_at FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

module.exports = router;
