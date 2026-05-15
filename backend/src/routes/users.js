const express = require('express');
const bcrypt = require('bcryptjs');
const { getDB } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// GET /api/users/search?q=... - search users for adding to projects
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

// GET /api/users/me - get own full profile
router.get('/me', (req, res) => {
  const db = getDB();
  const user = db.prepare('SELECT id, name, email, avatar_color, workspace_role, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// PUT /api/users/me - update own profile (name, avatar_color)
router.put('/me', (req, res) => {
  const { name, avatar_color } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Name is required' });

  const db = getDB();
  db.prepare('UPDATE users SET name = ?, avatar_color = ? WHERE id = ?')
    .run(name.trim(), avatar_color || '#5B5FFA', req.user.id);

  const updated = db.prepare('SELECT id, name, email, avatar_color, workspace_role, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json(updated);
});

// PUT /api/users/me/password - change password
router.put('/me/password', async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both current and new password are required' });
  if (newPassword.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' });

  const db = getDB();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });

  const hashed = await bcrypt.hash(newPassword, 10);
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashed, req.user.id);

  res.json({ message: 'Password changed successfully' });
});

// GET /api/users/:id
router.get('/:id', (req, res) => {
  const db = getDB();
  const user = db.prepare('SELECT id, name, email, avatar_color, created_at FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

module.exports = router;

