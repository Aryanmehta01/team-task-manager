import { useState, useEffect, useRef } from 'react';
import { users as usersAPI } from '../api';

export default function UserSelect({ value, onChange, placeholder = "Choose teammate..." }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const data = await usersAPI.search(query);
        setResults(data);
      } catch (err) {
        console.error("Failed to search users", err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchUsers, 300);
    return () => clearTimeout(timer);
  }, [query, isOpen]);

  const handleSelect = (user) => {
    onChange(user);
    setQuery('');
    setIsOpen(false);
  };

  return (
    <div className="custom-select-container" ref={containerRef}>
      <div 
        className={`form-input custom-select-trigger ${isOpen ? 'open' : ''}`} 
        onClick={() => setIsOpen(!isOpen)}
      >
        {value ? (
          <span className="selected-value">{value.name} <span style={{ color: 'var(--text-muted)' }}>({value.email})</span></span>
        ) : (
          <span className="placeholder">{placeholder}</span>
        )}
        <span className="dropdown-icon">^</span>
      </div>

      {isOpen && (
        <div className="custom-select-dropdown">
          <input
            type="text"
            className="custom-select-search"
            placeholder="Search by name or email..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            autoFocus
          />
          <div className="custom-select-options">
            {loading ? (
              <div className="custom-select-message">Loading...</div>
            ) : results.length === 0 ? (
              <div className="custom-select-message">No users found</div>
            ) : (
              results.map((user) => (
                <div 
                  key={user.id} 
                  className={`custom-select-option ${value?.id === user.id ? 'selected' : ''}`}
                  onClick={() => handleSelect(user)}
                >
                  <div style={{ fontWeight: 600 }}>{user.name}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {user.email} &bull; {user.role || 'Member'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
