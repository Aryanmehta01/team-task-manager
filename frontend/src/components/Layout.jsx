import { useState } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function getInitials(name) {
  return name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
}

export default function Layout({ children, title, subtitle, actions }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      {/* Mobile overlay backdrop */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={closeSidebar} />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        {/* Close button — mobile only */}
        <button className="sidebar-close-btn" onClick={closeSidebar} aria-label="Close menu">✕</button>

        <div className="sidebar-logo">
          <div className="logo-icon">⚡</div>
          <div className="logo-text">Task<span>Manager</span></div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-label">Main</div>

          <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <span className="icon">📊</span>Dashboard
          </NavLink>

          <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <span className="icon">📁</span>Projects
          </NavLink>

          <NavLink to="/my-tasks" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <span className="icon">✅</span>My Tasks
          </NavLink>

          <div className="nav-label" style={{ marginTop: 8 }}>Workspace</div>

          <NavLink to="/team" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <span className="icon">👥</span>Team
          </NavLink>
        </nav>

        <div className="sidebar-user">
          <Link to="/profile" onClick={closeSidebar} style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0, textDecoration: 'none' }}>
            <div className="user-avatar" style={{ background: user?.avatar_color || '#5B5FFA' }}>
              {getInitials(user?.name)}
            </div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-role" style={{ color: 'var(--accent)', fontSize: 11 }}>View profile →</div>
            </div>
          </Link>
          <button className="logout-btn" onClick={handleLogout} title="Logout">⏻</button>
        </div>
      </aside>

      <div className="main-content">
        <div className="topbar">
          {/* Hamburger — visible only on mobile */}
          <button
            className="hamburger-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <span /><span /><span />
          </button>

          <div style={{ flex: 1 }}>
            <div className="page-title">{title}</div>
            {subtitle && <div className="page-subtitle">{subtitle}</div>}
          </div>
          {actions && <div style={{ display: 'flex', gap: 10 }}>{actions}</div>}
        </div>

        <div className="page-container animate-fade-in">
          {children}
        </div>
      </div>
    </div>
  );
}
