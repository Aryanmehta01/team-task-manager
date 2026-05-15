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
  const [submitted, setSubmitted] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    projectsAPI.list()
      .then(setProjectList)
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (!form.name.trim()) return;
    setCreating(true);
    setError('');
    try {
      const project = await projectsAPI.create(form);
      setProjectList(prev => [project, ...prev]);
      setShowCreate(false);
      setSubmitted(false);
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
      <Modal isOpen={showCreate} onClose={() => { setShowCreate(false); setError(''); setSubmitted(false); }} title="New project">
        <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '20px' }}>
          You are added as a member automatically so you can assign yourself tasks.
        </div>
        <form className="modal-form" onSubmit={handleCreate} noValidate>
          {error && <div className="auth-error">⚠ {error}</div>}

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', gap: '4px', alignItems: 'center', fontSize: '12px', letterSpacing: '0.5px' }}>
              NAME <span style={{ color: 'var(--red)' }}>*</span>
            </label>
            <input
              type="text"
              className={`form-input ${submitted && !form.name.trim() ? 'error' : ''}`}
              placeholder="e.g. Website relaunch"
              value={form.name}
              onChange={e => {
                setForm({ ...form, name: e.target.value });
                if (submitted) setSubmitted(false);
              }}
              autoFocus
            />
            {submitted && !form.name.trim() && (
              <div style={{ color: 'var(--red)', fontSize: '12px', marginTop: '6px', display: 'flex', gap: '6px', alignItems: 'center', fontWeight: 600 }}>
                <span style={{ background: 'var(--red)', color: 'white', width: 14, height: 14, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px' }}>!</span> Project name is required.
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" style={{ fontSize: '12px', letterSpacing: '0.5px' }}>DESCRIPTION</label>
            <textarea
              className="form-input"
              placeholder="Optional context for your team"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              rows={2}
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

          <div className="modal-footer" style={{ justifyContent: 'flex-start' }}>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating...' : '+ Create project'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
