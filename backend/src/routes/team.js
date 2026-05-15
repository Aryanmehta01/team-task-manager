const express = require('express');
const { getDB } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// GET /api/team — all users with stats
router.get('/', (req, res) => {
  const db = getDB();

  const members = db.prepare(`
    SELECT
      u.id,
      u.name,
      u.email,
      u.avatar_color,
      u.workspace_role,
      u.created_at,
      COUNT(DISTINCT pm.project_id) AS project_count,
      COUNT(DISTINCT t.id)          AS task_count
    FROM users u
    LEFT JOIN project_members pm ON pm.user_id = u.id
    LEFT JOIN tasks t ON t.assignee_id = u.id
    GROUP BY u.id
    ORDER BY u.name ASC
  `).all();

  res.json(members);
});

// PUT /api/team/:userId/role — change workspace role (admin only)
router.put('/:userId/role', (req, res) => {
  const db = getDB();

  // Check requesting user is workspace admin
  const me = db.prepare('SELECT workspace_role FROM users WHERE id = ?').get(req.user.id);
  if (!me || me.workspace_role !== 'admin') {
    return res.status(403).json({ error: 'Only workspace admins can change roles' });
  }

  // Can't change own role
  if (Number(req.params.userId) === req.user.id) {
    return res.status(400).json({ error: 'You cannot change your own role' });
  }

  const { role } = req.body;
  if (!['admin', 'member'].includes(role)) {
    return res.status(400).json({ error: 'Role must be admin or member' });
  }

  db.prepare('UPDATE users SET workspace_role = ? WHERE id = ?').run(role, req.params.userId);
  const updated = db.prepare('SELECT id, name, email, avatar_color, workspace_role FROM users WHERE id = ?').get(req.params.userId);
  res.json(updated);
});

module.exports = router;
