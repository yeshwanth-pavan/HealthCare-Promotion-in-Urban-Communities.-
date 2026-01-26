// src/components/Reminder.js
import React, { useState, useEffect } from 'react';
import { authService, appointmentService } from '../appwrite/config';
import './Reminder.css';

const Reminder = () => {
  const [user, setUser] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [filter, setFilter] = useState('all');
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);

  const [reminderData, setReminderData] = useState({
    title: '',
    description: '',
    type: 'medication',
    date: '',
    time: '',
    repeat: 'none',
    frequency: 1,
    days: [],
    enabled: true,
    priority: 'medium',
    category: 'health'
  });

  const reminderTypes = [
    { value: 'medication', label: '💊 Medication', color: '#3B82F6' },
    { value: 'appointment', label: '🏥 Appointment', color: '#10B981' },
    { value: 'water', label: '💧 Water', color: '#06B6D4' },
    { value: 'meal', label: '🍎 Meal', color: '#F59E0B' },
    { value: 'exercise', label: '🏃 Exercise', color: '#EF4444' },
    { value: 'sleep', label: '😴 Sleep', color: '#8B5CF6' },
    { value: 'measurement', label: '📏 Measurement', color: '#EC4899' },
    { value: 'other', label: '📝 Other', color: '#6B7280' }
  ];

  const repeatOptions = [
    { value: 'none', label: 'Does not repeat' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'weekdays', label: 'Weekdays only' },
    { value: 'custom', label: 'Custom' }
  ];

  const daysOfWeek = [
    { value: 'sun', label: 'Sun', short: 'S' },
    { value: 'mon', label: 'Mon', short: 'M' },
    { value: 'tue', label: 'Tue', short: 'T' },
    { value: 'wed', label: 'Wed', short: 'W' },
    { value: 'thu', label: 'Thu', short: 'T' },
    { value: 'fri', label: 'Fri', short: 'F' },
    { value: 'sat', label: 'Sat', short: 'S' }
  ];

  const priorityLevels = [
    { value: 'low', label: 'Low', color: '#10B981', icon: '⬇️' },
    { value: 'medium', label: 'Medium', color: '#F59E0B', icon: '➡️' },
    { value: 'high', label: 'High', color: '#EF4444', icon: '⬆️' }
  ];

  const categories = [
    { value: 'health', label: 'Health', icon: '❤️' },
    { value: 'medication', label: 'Medication', icon: '💊' },
    { value: 'fitness', label: 'Fitness', icon: '💪' },
    { value: 'nutrition', label: 'Nutrition', icon: '🍎' },
    { value: 'appointment', label: 'Appointments', icon: '🏥' },
    { value: 'selfcare', label: 'Self-care', icon: '🧘' }
  ];

  // Initialize with sample reminders
  const sampleReminders = [
    {
      id: 1,
      title: 'Take Morning Medication',
      description: 'Take blood pressure medication',
      type: 'medication',
      date: new Date().toISOString().split('T')[0],
      time: '08:00',
      repeat: 'daily',
      days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      enabled: true,
      priority: 'high',
      category: 'medication',
      createdAt: new Date().toISOString()
    },
    {
      id: 2,
      title: 'Drink Water',
      description: 'Stay hydrated throughout the day',
      type: 'water',
      date: new Date().toISOString().split('T')[0],
      time: '09:00',
      repeat: 'daily',
      days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      frequency: 8,
      enabled: true,
      priority: 'medium',
      category: 'health',
      createdAt: new Date().toISOString()
    },
    {
      id: 3,
      title: 'Evening Walk',
      description: '30 minutes brisk walk',
      type: 'exercise',
      date: new Date().toISOString().split('T')[0],
      time: '18:00',
      repeat: 'weekdays',
      days: ['mon', 'tue', 'wed', 'thu', 'fri'],
      enabled: true,
      priority: 'medium',
      category: 'fitness',
      createdAt: new Date().toISOString()
    },
    {
      id: 4,
      title: 'Doctor Appointment',
      description: 'Annual checkup with Dr. Smith',
      type: 'appointment',
      date: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow
      time: '14:30',
      repeat: 'none',
      enabled: true,
      priority: 'high',
      category: 'appointment',
      createdAt: new Date().toISOString()
    }
  ];

  useEffect(() => {
    loadUser();
    loadReminders();
    loadUpcomingAppointments();
    checkDueReminders();
  }, []);

  useEffect(() => {
    // Simulate notifications for due reminders
    const notificationInterval = setInterval(() => {
      checkDueReminders();
    }, 60000); // Check every minute

    return () => clearInterval(notificationInterval);
  }, [reminders]);

  const loadUser = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const loadReminders = async () => {
    // In a real app, fetch from Appwrite
    // For now, use sample data
    setReminders(sampleReminders);
  };

  const loadUpcomingAppointments = async () => {
    if (!user) return;
    
    try {
      const response = await appointmentService.getUserAppointments(user.$id, true);
      const appointments = response.documents.slice(0, 5).map(appointment => ({
        id: appointment.$id,
        title: `Appointment with ${appointment.doctorName}`,
        date: appointment.date.split('T')[0],
        time: new Date(appointment.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        notes: appointment.notes,
        type: 'appointment'
      }));
      
      setUpcomingAppointments(appointments);
    } catch (error) {
      console.error('Error loading appointments:', error);
    }
  };

  const checkDueReminders = () => {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const today = now.toISOString().split('T')[0];
    const dayOfWeek = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][now.getDay()];

    const dueReminders = reminders.filter(reminder => {
      if (!reminder.enabled) return false;

      const reminderTime = parseInt(reminder.time.split(':')[0]) * 60 + parseInt(reminder.time.split(':')[1]);
      
      // Check if it's the right day
      let isCorrectDay = false;
      if (reminder.repeat === 'daily') {
        isCorrectDay = true;
      } else if (reminder.repeat === 'weekdays') {
        isCorrectDay = ['mon', 'tue', 'wed', 'thu', 'fri'].includes(dayOfWeek);
      } else if (reminder.repeat === 'weekly') {
        isCorrectDay = reminder.days.includes(dayOfWeek);
      } else if (reminder.repeat === 'none') {
        isCorrectDay = reminder.date === today;
      }

      // Check if it's time (within 5 minutes)
      const timeDiff = Math.abs(currentTime - reminderTime);
      return isCorrectDay && timeDiff <= 5;
    });

    // Show notifications for due reminders
    dueReminders.forEach(reminder => {
      showNotification(reminder);
    });
  };

  const showNotification = (reminder) => {
    if (!("Notification" in window)) {
      alert("This browser does not support desktop notification");
      return;
    }

    // Check if permission is granted
    if (Notification.permission === "granted") {
      createNotification(reminder);
    } else if (Notification.permission !== "denied") {
      Notification.requestPermission().then(permission => {
        if (permission === "granted") {
          createNotification(reminder);
        }
      });
    }
  };

  const createNotification = (reminder) => {
    const icon = reminderTypes.find(t => t.value === reminder.type)?.label.split(' ')[0];
    
    new Notification("HealthTrack Pro Reminder", {
      body: `${reminder.title}\n${reminder.description || ''}\nTime: ${reminder.time}`,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: `reminder-${reminder.id}`,
      requireInteraction: true
    });
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      if (name === 'days') {
        const updatedDays = reminderData.days.includes(value)
          ? reminderData.days.filter(day => day !== value)
          : [...reminderData.days, value];
        setReminderData(prev => ({ ...prev, days: updatedDays }));
      } else {
        setReminderData(prev => ({ ...prev, [name]: checked }));
      }
    } else {
      setReminderData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleDayToggle = (dayValue) => {
    setReminderData(prev => ({
      ...prev,
      days: prev.days.includes(dayValue)
        ? prev.days.filter(day => day !== dayValue)
        : [...prev.days, dayValue]
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newReminder = {
      id: editingReminder ? editingReminder.id : Date.now(),
      ...reminderData,
      createdAt: new Date().toISOString()
    };

    if (editingReminder) {
      setReminders(prev => prev.map(r => r.id === editingReminder.id ? newReminder : r));
    } else {
      setReminders(prev => [newReminder, ...prev]);
    }

    // Reset form
    setReminderData({
      title: '',
      description: '',
      type: 'medication',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      repeat: 'none',
      frequency: 1,
      days: [],
      enabled: true,
      priority: 'medium',
      category: 'health'
    });

    setEditingReminder(null);
    setShowForm(false);

    // Show success message
    showSuccessMessage(editingReminder ? 'updated' : 'created');
  };

  const showSuccessMessage = (action) => {
    const message = document.createElement('div');
    message.className = 'reminder-success-message';
    message.innerHTML = `
      <div class="success-content">
        <span class="success-icon">✅</span>
        <div>
          <h4>Reminder ${action} Successfully!</h4>
          <p>Your reminder has been ${action === 'created' ? 'set' : 'updated'}.</p>
        </div>
      </div>
    `;
    
    document.body.appendChild(message);
    
    setTimeout(() => {
      message.classList.add('show');
    }, 10);
    
    setTimeout(() => {
      message.classList.remove('show');
      setTimeout(() => {
        document.body.removeChild(message);
      }, 300);
    }, 3000);
  };

  const handleEdit = (reminder) => {
    setReminderData({
      title: reminder.title,
      description: reminder.description || '',
      type: reminder.type,
      date: reminder.date,
      time: reminder.time,
      repeat: reminder.repeat,
      frequency: reminder.frequency || 1,
      days: reminder.days || [],
      enabled: reminder.enabled,
      priority: reminder.priority,
      category: reminder.category || 'health'
    });
    setEditingReminder(reminder);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this reminder?')) {
      setReminders(prev => prev.filter(r => r.id !== id));
      showSuccessMessage('deleted');
    }
  };

  const toggleReminder = (id) => {
    setReminders(prev => prev.map(r => 
      r.id === id ? { ...r, enabled: !r.enabled } : r
    ));
  };

  const getNextOccurrence = (reminder) => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const reminderTime = parseInt(reminder.time.split(':')[0]) * 60 + parseInt(reminder.time.split(':')[1]);

    if (reminder.repeat === 'none') {
      if (reminder.date === today) {
        return reminderTime > currentTime ? 'Today' : 'Past due';
      }
      return new Date(reminder.date).toLocaleDateString();
    }

    if (reminder.repeat === 'daily') {
      return reminderTime > currentTime ? 'Today' : 'Tomorrow';
    }

    return 'Recurring';
  };

  const getFilteredReminders = () => {
    switch(filter) {
      case 'active':
        return reminders.filter(r => r.enabled);
      case 'inactive':
        return reminders.filter(r => !r.enabled);
      case 'today':
        const today = new Date().toISOString().split('T')[0];
        return reminders.filter(r => 
          r.enabled && (r.repeat !== 'none' || r.date === today)
        );
      case 'high':
        return reminders.filter(r => r.priority === 'high');
      default:
        return reminders;
    }
  };

  const getReminderCounts = () => {
    const active = reminders.filter(r => r.enabled).length;
    const dueToday = reminders.filter(r => {
      const today = new Date().toISOString().split('T')[0];
      return r.enabled && (r.repeat !== 'none' || r.date === today);
    }).length;
    const highPriority = reminders.filter(r => r.priority === 'high').length;

    return { active, dueToday, highPriority };
  };

  const { active, dueToday, highPriority } = getReminderCounts();

  const requestNotificationPermission = () => {
    if (!("Notification" in window)) {
      alert("This browser does not support desktop notifications");
      return;
    }

    if (Notification.permission === "granted") {
      alert("Notifications are already enabled!");
    } else {
      Notification.requestPermission().then(permission => {
        if (permission === "granted") {
          alert("Notifications enabled! You'll receive reminders as desktop notifications.");
        } else {
          alert("Notifications blocked. You can enable them in your browser settings.");
        }
      });
    }
  };

  return (
    <div className="reminder-container">
      {/* Header */}
      <div className="reminder-header">
        <h2>
          <span className="header-icon">⏰</span>
          Health Reminders
        </h2>
        <p className="header-subtitle">
          Never miss a dose, appointment, or health activity
        </p>
      </div>

      {/* Stats Overview */}
      <div className="reminder-stats">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">⏰</div>
            <div className="stat-content">
              <div className="stat-value">{reminders.length}</div>
              <div className="stat-label">Total Reminders</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-content">
              <div className="stat-value">{active}</div>
              <div className="stat-label">Active</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">📅</div>
            <div className="stat-content">
              <div className="stat-value">{dueToday}</div>
              <div className="stat-label">Due Today</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">⚠️</div>
            <div className="stat-content">
              <div className="stat-value">{highPriority}</div>
              <div className="stat-label">High Priority</div>
            </div>
          </div>
        </div>
      </div>

      <div className="reminder-content">
        {/* Left Column: Reminder List & Controls */}
        <div className="left-column">
          {/* Controls */}
          <div className="controls-section">
            <div className="filter-controls">
              <div className="filter-buttons">
                {['all', 'active', 'today', 'high'].map(filterType => (
                  <button
                    key={filterType}
                    className={`filter-btn ${filter === filterType ? 'active' : ''}`}
                    onClick={() => setFilter(filterType)}
                  >
                    {filterType.charAt(0).toUpperCase() + filterType.slice(1)}
                  </button>
                ))}
              </div>
              <button 
                className="add-reminder-btn"
                onClick={() => {
                  setShowForm(true);
                  setEditingReminder(null);
                }}
              >
                <span className="btn-icon">+</span>
                Add Reminder
              </button>
            </div>

            <div className="notification-controls">
              <button 
                className="notification-btn"
                onClick={requestNotificationPermission}
              >
                <span className="btn-icon">🔔</span>
                Enable Notifications
              </button>
              <div className="notification-info">
                <span className="info-icon">💡</span>
                <span>Get desktop notifications for due reminders</span>
              </div>
            </div>
          </div>

          {/* Reminders List */}
          <div className="reminders-list-section">
            <h3>
              <span className="section-icon">📋</span>
              Your Reminders
            </h3>
            
            {getFilteredReminders().length > 0 ? (
              <div className="reminders-list">
                {getFilteredReminders().map(reminder => {
                  const typeConfig = reminderTypes.find(t => t.value === reminder.type);
                  const priorityConfig = priorityLevels.find(p => p.value === reminder.priority);
                  
                  return (
                    <div 
                      key={reminder.id} 
                      className={`reminder-card ${!reminder.enabled ? 'disabled' : ''}`}
                    >
                      <div className="reminder-header-row">
                        <div className="reminder-type" style={{ color: typeConfig?.color }}>
                          <span className="type-icon">{typeConfig?.label.split(' ')[0]}</span>
                          <span className="type-label">{typeConfig?.label.split(' ')[1]}</span>
                        </div>
                        <div className="reminder-actions">
                          <button 
                            className={`toggle-btn ${reminder.enabled ? 'active' : ''}`}
                            onClick={() => toggleReminder(reminder.id)}
                            title={reminder.enabled ? 'Disable' : 'Enable'}
                          >
                            {reminder.enabled ? '🔔' : '🔕'}
                          </button>
                          <button 
                            className="edit-btn"
                            onClick={() => handleEdit(reminder)}
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button 
                            className="delete-btn"
                            onClick={() => handleDelete(reminder.id)}
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>

                      <div className="reminder-content-row">
                        <h4 className="reminder-title">{reminder.title}</h4>
                        {reminder.description && (
                          <p className="reminder-description">{reminder.description}</p>
                        )}
                      </div>

                      <div className="reminder-details-row">
                        <div className="time-details">
                          <span className="time-icon">🕒</span>
                          <span className="time-value">{reminder.time}</span>
                          {reminder.repeat !== 'none' && (
                            <span className="repeat-badge">
                              {repeatOptions.find(r => r.value === reminder.repeat)?.label}
                            </span>
                          )}
                        </div>
                        
                        <div className="next-occurrence">
                          <span className="next-label">Next:</span>
                          <span className="next-value">{getNextOccurrence(reminder)}</span>
                        </div>
                      </div>

                      <div className="reminder-footer">
                        <div className="priority-tag" style={{ 
                          backgroundColor: priorityConfig?.color + '20',
                          color: priorityConfig?.color
                        }}>
                          <span className="priority-icon">{priorityConfig?.icon}</span>
                          <span className="priority-label">{priorityConfig?.label}</span>
                        </div>
                        
                        {reminder.frequency > 1 && reminder.type === 'water' && (
                          <div className="frequency-badge">
                            <span className="frequency-icon">💧</span>
                            <span className="frequency-value">{reminder.frequency}x/day</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-reminders">
                <div className="empty-icon">⏰</div>
                <h4>No reminders found</h4>
                <p>Create your first reminder to get started!</p>
                <button 
                  className="create-first-btn"
                  onClick={() => setShowForm(true)}
                >
                  + Create First Reminder
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Form & Appointments */}
        <div className="right-column">
          {/* Reminder Form */}
          {showForm && (
            <div className="reminder-form-section">
              <h3>
                <span className="section-icon">
                  {editingReminder ? '✏️' : '➕'}
                </span>
                {editingReminder ? 'Edit Reminder' : 'Create New Reminder'}
              </h3>

              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  {/* Reminder Type */}
                  <div className="form-section">
                    <h4>Reminder Type</h4>
                    <div className="type-grid">
                      {reminderTypes.map(type => (
                        <button
                          key={type.value}
                          type="button"
                          className={`type-option ${reminderData.type === type.value ? 'selected' : ''}`}
                          style={{ '--type-color': type.color }}
                          onClick={() => setReminderData(prev => ({ ...prev, type: type.value }))}
                        >
                          <span className="type-icon-large">{type.label.split(' ')[0]}</span>
                          <span className="type-label">{type.label.split(' ')[1]}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="form-group">
                    <label htmlFor="title">
                      <span className="label-icon">📝</span>
                      Title *
                    </label>
                    <input
                      type="text"
                      id="title"
                      name="title"
                      value={reminderData.title}
                      onChange={handleInputChange}
                      placeholder="e.g., Take morning medication"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="description">
                      <span className="label-icon">📋</span>
                      Description (Optional)
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      value={reminderData.description}
                      onChange={handleInputChange}
                      placeholder="Add details about this reminder..."
                      rows="3"
                    />
                  </div>

                  {/* Date & Time */}
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="date">
                        <span className="label-icon">📅</span>
                        Date
                      </label>
                      <input
                        type="date"
                        id="date"
                        name="date"
                        value={reminderData.date}
                        onChange={handleInputChange}
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="time">
                        <span className="label-icon">🕒</span>
                        Time
                      </label>
                      <input
                        type="time"
                        id="time"
                        name="time"
                        value={reminderData.time}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                  </div>

                  {/* Repeat Settings */}
                  <div className="form-section">
                    <h4>Repeat Settings</h4>
                    <div className="repeat-options">
                      {repeatOptions.map(option => (
                        <button
                          key={option.value}
                          type="button"
                          className={`repeat-option ${reminderData.repeat === option.value ? 'selected' : ''}`}
                          onClick={() => setReminderData(prev => ({ ...prev, repeat: option.value }))}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>

                    {/* Days selection for custom repeat */}
                    {reminderData.repeat === 'weekly' && (
                      <div className="days-selection">
                        <h5>Select Days:</h5>
                        <div className="days-grid">
                          {daysOfWeek.map(day => (
                            <button
                              key={day.value}
                              type="button"
                              className={`day-option ${reminderData.days.includes(day.value) ? 'selected' : ''}`}
                              onClick={() => handleDayToggle(day.value)}
                            >
                              {day.short}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Frequency for water reminders */}
                    {reminderData.type === 'water' && (
                      <div className="frequency-selection">
                        <label htmlFor="frequency">
                          <span className="label-icon">💧</span>
                          Times per day
                        </label>
                        <input
                          type="range"
                          id="frequency"
                          name="frequency"
                          value={reminderData.frequency}
                          onChange={handleInputChange}
                          min="1"
                          max="12"
                        />
                        <div className="frequency-value">{reminderData.frequency} times/day</div>
                      </div>
                    )}
                  </div>

                  {/* Priority & Category */}
                  <div className="form-row">
                    <div className="form-group">
                      <h4>
                        <span className="label-icon">⚠️</span>
                        Priority
                      </h4>
                      <div className="priority-options">
                        {priorityLevels.map(level => (
                          <button
                            key={level.value}
                            type="button"
                            className={`priority-option ${reminderData.priority === level.value ? 'selected' : ''}`}
                            style={{ '--priority-color': level.color }}
                            onClick={() => setReminderData(prev => ({ ...prev, priority: level.value }))}
                          >
                            <span className="priority-icon">{level.icon}</span>
                            <span>{level.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="form-group">
                      <h4>
                        <span className="label-icon">🏷️</span>
                        Category
                      </h4>
                      <div className="category-options">
                        {categories.map(category => (
                          <button
                            key={category.value}
                            type="button"
                            className={`category-option ${reminderData.category === category.value ? 'selected' : ''}`}
                            onClick={() => setReminderData(prev => ({ ...prev, category: category.value }))}
                          >
                            <span className="category-icon">{category.icon}</span>
                            <span>{category.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Enabled Switch */}
                  <div className="form-group">
                    <label className="switch">
                      <input
                        type="checkbox"
                        name="enabled"
                        checked={reminderData.enabled}
                        onChange={handleInputChange}
                      />
                      <span className="slider"></span>
                      <span className="switch-label">
                        {reminderData.enabled ? '🔔 Active' : '🔕 Inactive'}
                      </span>
                    </label>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="form-actions">
                  <button 
                    type="button" 
                    className="cancel-btn"
                    onClick={() => {
                      setShowForm(false);
                      setEditingReminder(null);
                      setReminderData({
                        title: '',
                        description: '',
                        type: 'medication',
                        date: new Date().toISOString().split('T')[0],
                        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        repeat: 'none',
                        frequency: 1,
                        days: [],
                        enabled: true,
                        priority: 'medium',
                        category: 'health'
                      });
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="save-btn">
                    {editingReminder ? 'Update Reminder' : 'Create Reminder'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Upcoming Appointments */}
          <div className="appointments-section">
            <h3>
              <span className="section-icon">🏥</span>
              Upcoming Appointments
            </h3>
            
            {upcomingAppointments.length > 0 ? (
              <div className="appointments-list">
                {upcomingAppointments.map(appointment => (
                  <div key={appointment.id} className="appointment-card">
                    <div className="appointment-icon">🏥</div>
                    <div className="appointment-details">
                      <h4 className="appointment-title">{appointment.title}</h4>
                      <div className="appointment-time">
                        <span className="date">{appointment.date}</span>
                        <span className="time">{appointment.time}</span>
                      </div>
                      {appointment.notes && (
                        <p className="appointment-notes">{appointment.notes}</p>
                      )}
                    </div>
                    <button 
                      className="set-reminder-btn"
                      onClick={() => {
                        setReminderData({
                          title: appointment.title,
                          description: appointment.notes || '',
                          type: 'appointment',
                          date: appointment.date,
                          time: appointment.time,
                          repeat: 'none',
                          frequency: 1,
                          days: [],
                          enabled: true,
                          priority: 'high',
                          category: 'appointment'
                        });
                        setShowForm(true);
                      }}
                    >
                      ⏰ Set Reminder
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-appointments">
                <div className="empty-icon">🏥</div>
                <p>No upcoming appointments</p>
                <a href="/appointments" className="book-appointment-link">
                  Book an appointment →
                </a>
              </div>
            )}
          </div>

          {/* Quick Templates */}
          <div className="templates-section">
            <h3>
              <span className="section-icon">⚡</span>
              Quick Templates
            </h3>
            <p className="section-description">
              Common health reminders you can use
            </p>
            
            <div className="templates-grid">
              {[
                { title: 'Morning Meds', time: '08:00', type: 'medication', color: '#3B82F6' },
                { title: 'Lunchtime Walk', time: '12:30', type: 'exercise', color: '#EF4444' },
                { title: 'Drink Water', time: '10:00', type: 'water', color: '#06B6D4' },
                { title: 'Evening Meds', time: '20:00', type: 'medication', color: '#3B82F6' },
                { title: 'Bedtime', time: '22:00', type: 'sleep', color: '#8B5CF6' },
                { title: 'Weekly Weigh-in', time: '09:00', type: 'measurement', color: '#EC4899' }
              ].map((template, index) => (
                <button
                  key={index}
                  className="template-card"
                  style={{ '--template-color': template.color }}
                  onClick={() => {
                    const typeConfig = reminderTypes.find(t => t.value === template.type);
                    setReminderData(prev => ({
                      ...prev,
                      title: template.title,
                      type: template.type,
                      time: template.time,
                      priority: template.type === 'medication' ? 'high' : 'medium'
                    }));
                    setShowForm(true);
                  }}
                >
                  <div className="template-icon" style={{ backgroundColor: template.color + '20' }}>
                    {reminderTypes.find(t => t.value === template.type)?.label.split(' ')[0]}
                  </div>
                  <div className="template-content">
                    <h4 className="template-title">{template.title}</h4>
                    <div className="template-time">{template.time}</div>
                  </div>
                  <div className="template-action">+ Add</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tips Section */}
      <div className="tips-section">
        <h3>
          <span className="section-icon">💡</span>
          Tips for Effective Reminders
        </h3>
        <div className="tips-grid">
          <div className="tip-card">
            <div className="tip-icon">⏰</div>
            <h4>Set Consistent Times</h4>
            <p>Keep medication and health routines at the same time daily</p>
          </div>
          <div className="tip-card">
            <div className="tip-icon">🔔</div>
            <h4>Enable Notifications</h4>
            <p>Allow desktop notifications for important reminders</p>
          </div>
          <div className="tip-card">
            <div className="tip-icon">🏷️</div>
            <h4>Use Categories</h4>
            <p>Categorize reminders for better organization</p>
          </div>
          <div className="tip-card">
            <div className="tip-icon">⚠️</div>
            <h4>Prioritize</h4>
            <p>Mark critical medications as high priority</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reminder;