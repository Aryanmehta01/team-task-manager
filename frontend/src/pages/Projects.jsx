import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { projects as projectsAPI } from '../api';

const PROJECT_COLORS = [
  '#5B5FFA', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#06B6D4', '#F97316'
];

function getInitials(name) {
  return name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
}

export default function Projects() {
  const [projectList, setProjectList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', color: '#5B5FFA' });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    projectsAPI.list()
      .then(setProjectList)
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setCreating(true);
    setError('');
    try {
      const project = await projectsAPI.create(form);
      setProjectList(prev => [project, ...prev]);
      setShowCreate(false);
      setForm({ name: '', description: '', color: '#5B5FFA' });
      navigate(`/projects/${project.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <Layout
      title="Projects"
      subtitle={`${projectList.length} project${projectList.length !== 1 ? 's' : ''} in your workspace`}
      actions={
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + New Project
        </button>
      }
    >
      {loading ? (
        <div className="page-loader"><div className="spinner"></div></div>
      ) : projectList.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 40 }}>
          <div className="empty-icon">📁</div>
          <div className="empty-title">No projects yet</div>
          <div className="empty-text">Create your first project to get started</div>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Create Project</button>
        </div>
      ) : (
        <div className="projects-grid mt-6">
          {projectList.map(project => {
            const pct = project.task_count > 0
              ? Math.round((project.done_count / project.task_count) * 100) : 0;

            return (
              <div
                key={project.id}
                className="project-card"
                style={{ '--project-color': project.color }}
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <div className="project-card-header">
                  <div className="project-icon" style={{ background: `${project.color}20` }}>
                    <span style={{ fontSize: 22 }}>📂</span>
                  </div>
                  <span className={`role-badge role-${project.user_role}`}>{project.user_role}</span>
                </div>

                <div className="project-title">{project.name}</div>
                <div className="project-description">{project.description || 'No description'}</div>

                <div className="project-progress">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>
                    <span>{project.done_count}/{project.task_count} tasks done</span>
                    <span style={{ color: project.color }}>{pct}%</span>
                  </div>
                  <div className="progress-bar-bg">
                    <div className="progress-bar-fill" style={{ width: `${pct}%`, background: project.color }} />
                  </div>
                </div>

                <div className="project-meta">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12 }}>👤</span>
                    <span>{project.owner_name}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span>👥</span>
                    <span>{project.member_count} member{project.member_count !== 1 ? 's' : ''}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Project Modal */}
      <Modal isOpen={showCreate} onClose={() => { setShowCreate(false); setError(''); }} title="New Project">
        <form className="modal-form" onSubmit={handleCreate}>
          {error && <div className="auth-error">⚠ {error}</div>}

          <div className="form-group">
            <label className="form-label">Project name *</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Marketing Website Redesign"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-input"
              placeholder="What is this project about?"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Color</label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {PROJECT_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  style={{
                    width: 32, height: 32, borderRadius: '50%', background: c,
                    border: form.color === c ? `3px solid white` : '3px solid transparent',
                    boxShadow: form.color === c ? `0 0 0 2px ${c}` : 'none',
                    cursor: 'pointer', transition: 'all 0.2s'
                  }}
                />
              ))}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => { setShowCreate(false); setError(''); }}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating...' : '+ Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
