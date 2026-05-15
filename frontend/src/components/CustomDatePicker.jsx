import { useState, useEffect, useRef } from 'react';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export default function CustomDatePicker({ value, onChange, placeholder = "Pick date & time" }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  
  const initialDate = value ? new Date(value) : new Date();
  const [currentMonth, setCurrentMonth] = useState(initialDate.getMonth());
  const [currentYear, setCurrentYear] = useState(initialDate.getFullYear());
  
  const [selectedDate, setSelectedDate] = useState(value ? new Date(value) : null);
  const [hours, setHours] = useState(value ? new Date(value).getHours() : 0);
  const [minutes, setMinutes] = useState(value ? new Date(value).getMinutes() : 0);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePrevMonth = () => {
    // Don't go before the current month
    const now = new Date();
    if (currentYear === now.getFullYear() && currentMonth === now.getMonth()) return;
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const getDaysInMonth = (month, year) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (month, year) => new Date(year, month, 1).getDay();

  const today = new Date();
  const isPast = (day) => {
    const cellDate = new Date(currentYear, currentMonth, day);
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return cellDate < todayStart;
  };

  const isToday = (day) =>
    day === today.getDate() &&
    currentMonth === today.getMonth() &&
    currentYear === today.getFullYear();

  const isSelected = (day) =>
    selectedDate &&
    selectedDate.getDate() === day &&
    selectedDate.getMonth() === currentMonth &&
    selectedDate.getFullYear() === currentYear;
  
  const daysInMonth = getDaysInMonth(currentMonth, currentYear);
  const firstDay = getFirstDayOfMonth(currentMonth, currentYear);
  
  const days = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  const handleSelectDate = (day) => {
    const newDate = new Date(currentYear, currentMonth, day, hours, minutes);
    setSelectedDate(newDate);
  };

  const handleDone = () => {
    if (selectedDate) {
      const finalDate = new Date(selectedDate);
      finalDate.setHours(hours);
      finalDate.setMinutes(minutes);
      // Return local ISO string or format
      const pad = (n) => n.toString().padStart(2, '0');
      const formatted = `${finalDate.getFullYear()}-${pad(finalDate.getMonth() + 1)}-${pad(finalDate.getDate())}T${pad(finalDate.getHours())}:${pad(finalDate.getMinutes())}`;
      onChange(formatted);
    }
    setIsOpen(false);
  };

  const setNow = () => {
    const now = new Date();
    setCurrentMonth(now.getMonth());
    setCurrentYear(now.getFullYear());
    setSelectedDate(now);
    setHours(now.getHours());
    setMinutes(now.getMinutes());
  };

  // Prev-month button should be disabled when already at current month
  const isPrevMonthDisabled = () => {
    const now = new Date();
    return currentYear === now.getFullYear() && currentMonth === now.getMonth();
  };

  const incrementHour = () => setHours((h) => (h + 1) % 24);
  const decrementHour = () => setHours((h) => (h - 1 + 24) % 24);
  const incrementMinute = () => setMinutes((m) => (m + 1) % 60);
  const decrementMinute = () => setMinutes((m) => (m - 1 + 60) % 60);

  const displayValue = value ? new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

  return (
    <div className="datepicker-container" ref={containerRef}>
      <div 
        className={`form-input datepicker-trigger ${isOpen ? 'open' : ''}`} 
        onClick={() => setIsOpen(!isOpen)}
        style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
      >
        <span>📅</span>
        {value ? (
          <span style={{ color: 'var(--text-primary)' }}>{displayValue}</span>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>{placeholder}</span>
        )}
      </div>

      {isOpen && (
        <div className="datepicker-popup animate-fade-in">
          <div className="datepicker-header">
            <button
              type="button"
              onClick={handlePrevMonth}
              disabled={isPrevMonthDisabled()}
              style={{ opacity: isPrevMonthDisabled() ? 0.3 : 1, cursor: isPrevMonthDisabled() ? 'not-allowed' : 'pointer' }}
            >&lt;</button>
            <div className="datepicker-title">{MONTHS[currentMonth]} {currentYear}</div>
            <button type="button" onClick={handleNextMonth}>&gt;</button>
          </div>

          <div className="datepicker-grid">
            {DAYS.map(day => (
              <div key={day} className="datepicker-day-name">{day}</div>
            ))}
            {days.map((day, i) => (
              <div key={i} className="datepicker-cell">
                {day && (
                  <button
                    type="button"
                    className={`datepicker-day ${isSelected(day) ? 'selected' : ''} ${isToday(day) && !isSelected(day) ? 'today' : ''} ${isPast(day) ? 'past' : ''}`}
                    onClick={() => !isPast(day) && handleSelectDate(day)}
                    disabled={isPast(day)}
                    title={isPast(day) ? 'Past dates cannot be selected' : ''}
                  >
                    {day}
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="datepicker-footer">
            <div className="time-selector">
              <span style={{ fontSize: '16px', color: 'var(--text-muted)' }}>🕒</span>
              <div className="time-spinner">
                <button type="button" onClick={incrementHour}>▴</button>
                <div className="time-value">{hours.toString().padStart(2, '0')}</div>
                <button type="button" onClick={decrementHour}>▾</button>
              </div>
              <span style={{ fontWeight: 'bold' }}>:</span>
              <div className="time-spinner">
                <button type="button" onClick={incrementMinute}>▴</button>
                <div className="time-value">{minutes.toString().padStart(2, '0')}</div>
                <button type="button" onClick={decrementMinute}>▾</button>
              </div>
              <span className="past-locked">Past locked</span>
            </div>
            <div className="datepicker-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={setNow}>Now</button>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleDone}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
