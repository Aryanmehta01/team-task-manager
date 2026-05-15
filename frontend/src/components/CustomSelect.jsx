import { useState, useEffect, useRef } from 'react';

/**
 * CustomSelect — themed dropdown replacing native <select>
 * Props:
 *   options: [{ value, label, meta?, icon? }]
 *   value: current value string
 *   onChange: (value) => void
 *   placeholder?: string
 */
export default function CustomSelect({ options, value, onChange, placeholder = 'Select...', disabled = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const selected = options.find(o => String(o.value) === String(value));

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (opt) => {
    if (disabled) return;
    onChange(opt.value);
    setIsOpen(false);
  };

  return (
    <div className={`custom-select-container ${disabled ? 'disabled' : ''}`} ref={containerRef}>
      <div
        className={`form-input custom-select-trigger ${isOpen ? 'open' : ''}`}
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        style={{
          cursor: disabled ? 'not-allowed' : 'pointer',
          userSelect: 'none',
          opacity: disabled ? 0.7 : 1,
          background: disabled ? 'var(--bg-overlay)' : undefined,
        }}
      >
        {selected ? (
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {selected.icon && <span>{selected.icon}</span>}
            <span style={{ color: selected.color || 'var(--text-primary)' }}>{selected.label}</span>
            {selected.meta && <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 4 }}>{selected.meta}</span>}
          </span>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>{placeholder}</span>
        )}
        <span style={{
          fontSize: 10,
          color: 'var(--text-muted)',
          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
          transition: 'transform 0.2s',
          display: 'inline-block'
        }}>▼</span>
      </div>

      {isOpen && (
        <div className="custom-select-dropdown animate-fade-in">
          <div className="custom-select-options">
            {options.map((opt) => (
              <div
                key={opt.value}
                className={`custom-select-option ${String(opt.value) === String(value) ? 'selected' : ''}`}
                onClick={() => handleSelect(opt)}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {opt.icon && <span>{opt.icon}</span>}
                  <span style={{ color: opt.color || 'var(--text-primary)', fontWeight: 600 }}>{opt.label}</span>
                </span>
                {opt.meta && (
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{opt.meta}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
