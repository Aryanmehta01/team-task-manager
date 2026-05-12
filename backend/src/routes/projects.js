const express = require('express');
const { getDB } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// Helper: check if user is admin of project
function isProjectAdmin(db, projectId, userId) {
  const member = db.prepare(
    'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?'
  ).get(projectId, userId);
  return member && member.role === 'admin';
}

// Helper: check if user is member/admin of project
function isProjectMember(db, projectId, userId) {
  const member = db.prepare(
    'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?'
  ).get(projectId, userId);
  return !!member;
}

// GET /api/projects - list all projects user belongs to
router.get('/', (req, res) => {
  const db = getDB();
  const projects = db.prepare(`
    SELECT p.*, u.name as owner_name, u.avatar_color as owner_color,
           pm.role as user_role,
           (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as task_count,
           (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'done') as done_count,
           (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) as member_count
    FROM projects p
    JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = ?
    JOIN users u ON p.owner_id = u.id
    ORDER BY p.created_at DESC
  `).all(req.user.id);
  res.json(projects);
});

// POST /api/projects - create new project
router.post('/', (req, res) => {
  const { name, description, color } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name required' });

  const db = getDB();
  const result = db.prepare(
    'INSERT INTO projects (name, description, color, owner_id) VALUES (?, ?, ?, ?)'
  ).run(name, description || null, color || '#5B5FFA', req.user.id);

  // Add creator as admin member
  db.prepare(
    'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)'
  ).run(result.lastInsertRowid, req.user.id, 'admin');

  const project = db.prepare(`
    SELECT p.*, u.name as owner_name, pm.role as user_role,
           0 as task_count, 0 as done_count, 1 as member_count
    FROM projects p
    JOIN users u ON p.owner_id = u.id
    JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = ?
    WHERE p.id = ?
  `).get(req.user.id, result.lastInsertRowid);

  res.status(201).json(project);
});

// GET /api/projects/:id - single project with members
router.get('/:id', (req, res) => {
  const db = getDB();
  if (!isProjectMember(db, req.params.id, req.user.id)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const project = db.prepare(`
    SELECT p.*, u.name as owner_name, pm.role as user_role
    FROM projects p
    JOIN users u ON p.owner_id = u.id
    JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = ?
    WHERE p.id = ?
  `).get(req.user.id, req.params.id);

  if (!project) return res.status(404).json({ error: 'Project not found' });

  const members = db.prepare(`
    SELECT u.id, u.name, u.email, u.avatar_color, pm.role, pm.joined_at
    FROM project_members pm
    JOIN users u ON pm.user_id = u.id
    WHERE pm.project_id = ?
    ORDER BY pm.role DESC, u.name ASC
  `).all(req.params.id);

  res.json({ ...project, members });
});

// PUT /api/projects/:id - update project (admin only)
router.put('/:id', (req, res) => {
  const db = getDB();
  if (!isProjectAdmin(db, req.params.id, req.user.id)) {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { name, description, color } = req.body;
  db.prepare(
    'UPDATE projects SET name = COALESCE(?, name), description = COALESCE(?, description), color = COALESCE(?, color) WHERE id = ?'
  ).run(name || null, description || null, color || null, req.params.id);

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  res.json(project);
});

// DELETE /api/projects/:id - delete project (admin only)
router.delete('/:id', (req, res) => {
  const db = getDB();
  if (!isProjectAdmin(db, req.params.id, req.user.id)) {
    return res.status(403).json({ error: 'Admin access required' });
  }

  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.json({ message: 'Project deleted' });
});

// POST /api/projects/:id/members - add member (admin only)
router.post('/:id/members', (req, res) => {
  const db = getDB();
  if (!isProjectAdmin(db, req.params.id, req.user.id)) {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { email, role } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });

  const user = db.prepare('SELECT id, name, email, avatar_color FROM users WHERE email = ?').get(email);
  if (!user) return res.status(404).json({ error: 'User not found' });

  try {
    db.prepare(
      'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)'
    ).run(req.params.id, user.id, role || 'member');

    res.status(201).json({ ...user, role: role || 'member' });
  } catch (err) {
    res.status(409).json({ error: 'User already a member' });
  }
});

// DELETE /api/projects/:id/members/:userId - remove member (admin only)
router.delete('/:id/members/:userId', (req, res) => {
  const db = getDB();
  if (!isProjectAdmin(db, req.params.id, req.user.id)) {
    return res.status(403).json({ error: 'Admin access required' });
  }

  // Cannot remove project owner
  const project = db.prepare('SELECT owner_id FROM projects WHERE id = ?').get(req.params.id);
  if (project.owner_id == req.params.userId) {
    return res.status(400).json({ error: 'Cannot remove project owner' });
  }

  db.prepare(
    'DELETE FROM project_members WHERE project_id = ? AND user_id = ?'
  ).run(req.params.id, req.params.userId);

  res.json({ message: 'Member removed' });
});

// PUT /api/projects/:id/members/:userId/role - update member role (admin only)
router.put('/:id/members/:userId/role', (req, res) => {
  const db = getDB();
  if (!isProjectAdmin(db, req.params.id, req.user.id)) {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { role } = req.body;
  if (!['admin', 'member'].includes(role)) {
    return res.status(400).json({ error: 'Role must be admin or member' });
  }

  db.prepare(
    'UPDATE project_members SET role = ? WHERE project_id = ? AND user_id = ?'
  ).run(role, req.params.id, req.params.userId);

  res.json({ message: 'Role updated' });
});

module.exports = router;
