import React, { useState, useEffect } from 'react';
import { exerciseLogService, authService } from '../appwrite/config';
import './ExerciseLog.css';

const ExerciseLog = () => {
  const [exerciseLogs, setExerciseLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [user, setUser] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const [formData, setFormData] = useState({
    activity: '',
    duration: '',
    caloriesBurned: '',
    intensity: 'moderate',
    distance: '',
    heartRate: '',
    notes: '',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5)
  });

  const [errors, setErrors] = useState({});

  // Exercise activities with icons and MET values
  const exerciseActivities = [
    { id: 'walking', name: 'Walking', icon: '🚶', met: 3.5 },
    { id: 'running', name: 'Running', icon: '🏃', met: 8.0 },
    { id: 'cycling', name: 'Cycling', icon: '🚴', met: 7.5 },
    { id: 'swimming', name: 'Swimming', icon: '🏊', met: 6.0 },
    { id: 'yoga', name: 'Yoga', icon: '🧘', met: 2.5 },
    { id: 'strength', name: 'Strength Training', icon: '💪', met: 3.5 },
    { id: 'hiit', name: 'HIIT', icon: '⚡', met: 8.0 },
    { id: 'dance', name: 'Dance', icon: '💃', met: 5.0 },
    { id: 'hiking', name: 'Hiking', icon: '🥾', met: 6.0 },
    { id: 'tennis', name: 'Tennis', icon: '🎾', met: 7.0 },
    { id: 'basketball', name: 'Basketball', icon: '🏀', met: 8.0 },
    { id: 'football', name: 'Football', icon: '⚽', met: 7.0 },
    { id: 'golf', name: 'Golf', icon: '⛳', met: 4.0 },
    { id: 'skiing', name: 'Skiing', icon: '⛷️', met: 7.0 },
    { id: 'rowing', name: 'Rowing', icon: '🚣', met: 7.0 },
    { id: 'boxing', name: 'Boxing', icon: '🥊', met: 8.5 },
    { id: 'martial-arts', name: 'Martial Arts', icon: '🥋', met: 7.0 },
    { id: 'pilates', name: 'Pilates', icon: '🧘‍♀️', met: 3.0 },
    { id: 'elliptical', name: 'Elliptical', icon: '🏃‍♀️', met: 5.0 },
    { id: 'stair-climber', name: 'Stair Climber', icon: '🏃‍♂️', met: 6.0 },
    { id: 'jump-rope', name: 'Jump Rope', icon: '🔄', met: 8.5 },
    { id: 'rock-climbing', name: 'Rock Climbing', icon: '🧗', met: 8.0 }
  ];

  // Intensity levels
  const intensityLevels = [
    { value: 'light', label: 'Light', color: '#10B981' },
    { value: 'moderate', label: 'Moderate', color: '#3B82F6' },
    { value: 'vigorous', label: 'Vigorous', color: '#F59E0B' },
    { value: 'extreme', label: 'Extreme', color: '#EF4444' }
  ];

  // Filters
  const filters = [
    { id: 'all', label: 'All Activities', icon: '📊' },
    { id: 'today', label: 'Today', icon: '📌' },
    { id: 'week', label: 'This Week', icon: '📅' },
    { id: 'month', label: 'This Month', icon: '🗓️' },
    { id: 'cardio', label: 'Cardio', icon: '❤️' },
    { id: 'strength', label: 'Strength', icon: '💪' },
    { id: 'flexibility', label: 'Flexibility', icon: '🧘' }
  ];

  // Stats data
  const [stats, setStats] = useState({
    totalCalories: 0,
    totalDuration: 0,
    totalActivities: 0,
    avgIntensity: 'moderate',
    streakDays: 0,
    weeklyGoal: 150, // minutes per week
    goalProgress: 0
  });

  useEffect(() => {
    loadUserAndLogs();
  }, []);

  useEffect(() => {
    filterLogs();
    calculateStats();
  }, [exerciseLogs, activeFilter, selectedDate]);

  const loadUserAndLogs = async () => {
    setIsLoading(true);
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      await loadExerciseLogs(currentUser.$id);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadExerciseLogs = async (userId) => {
    try {
      const response = await exerciseLogService.getUserExerciseLogs(userId);
      const sortedLogs = response.documents.sort((a, b) => 
        new Date(b.date) - new Date(a.date)
      );
      setExerciseLogs(sortedLogs);
    } catch (error) {
      console.error('Error loading exercise logs:', error);
    }
  };

  const filterLogs = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    let filtered = [...exerciseLogs];

    // Date-based filtering
    switch (activeFilter) {
      case 'today':
        filtered = filtered.filter(log => {
          const logDate = new Date(log.date);
          return logDate.toDateString() === today.toDateString();
        });
        break;
      case 'week':
        filtered = filtered.filter(log => {
          const logDate = new Date(log.date);
          return logDate >= weekStart;
        });
        break;
      case 'month':
        filtered = filtered.filter(log => {
          const logDate = new Date(log.date);
          return logDate >= monthStart;
        });
        break;
      case 'cardio':
        filtered = filtered.filter(log => 
          ['walking', 'running', 'cycling', 'swimming', 'hiit', 'dance', 'hiking', 
           'tennis', 'basketball', 'football', 'skiing', 'rowing', 'boxing', 
           'martial-arts', 'elliptical', 'stair-climber', 'jump-rope'].includes(log.activity)
        );
        break;
      case 'strength':
        filtered = filtered.filter(log => 
          ['strength', 'weight-lifting'].includes(log.activity)
        );
        break;
      case 'flexibility':
        filtered = filtered.filter(log => 
          ['yoga', 'pilates'].includes(log.activity)
        );
        break;
      default:
        // Show all
        break;
    }

    setFilteredLogs(filtered);
  };

  const calculateStats = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    
    // Filter logs for this week
    const weeklyLogs = exerciseLogs.filter(log => {
      const logDate = new Date(log.date);
      return logDate >= weekStart;
    });

    const totalCalories = weeklyLogs.reduce((sum, log) => sum + (log.caloriesBurned || 0), 0);
    const totalDuration = weeklyLogs.reduce((sum, log) => sum + (log.duration || 0), 0);
    const totalActivities = weeklyLogs.length;
    
    // Calculate average intensity
    const intensityValues = { light: 1, moderate: 2, vigorous: 3, extreme: 4 };
    const avgIntensityNum = weeklyLogs.length > 0 
      ? weeklyLogs.reduce((sum, log) => sum + (intensityValues[log.intensity] || 2), 0) / weeklyLogs.length
      : 2;
    
    let avgIntensity = 'moderate';
    if (avgIntensityNum <= 1.5) avgIntensity = 'light';
    else if (avgIntensityNum <= 2.5) avgIntensity = 'moderate';
    else if (avgIntensityNum <= 3.5) avgIntensity = 'vigorous';
    else avgIntensity = 'extreme';

    // Calculate streak (consecutive days with exercise)
    let streakDays = 0;
    const sortedDates = [...new Set(exerciseLogs.map(log => 
      new Date(log.date).toDateString()
    ))].sort((a, b) => new Date(b) - new Date(a));
    
    for (let i = 0; i < sortedDates.length; i++) {
      const currentDate = new Date(sortedDates[i]);
      const expectedDate = new Date(today);
      expectedDate.setDate(today.getDate() - i);
      
      if (currentDate.toDateString() === expectedDate.toDateString()) {
        streakDays++;
      } else {
        break;
      }
    }

    const goalProgress = Math.min((totalDuration / stats.weeklyGoal) * 100, 100);

    setStats({
      totalCalories,
      totalDuration,
      totalActivities,
      avgIntensity,
      streakDays,
      weeklyGoal: 150,
      goalProgress
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }

    // Auto-calculate calories when duration or activity changes
    if ((name === 'duration' || name === 'activity') && formData.duration) {
      calculateCalories();
    }
  };

  const calculateCalories = () => {
    if (!formData.duration || !formData.activity) return;

    const activity = exerciseActivities.find(a => a.id === formData.activity);
    if (!activity) return;

    // Simplified calorie calculation: MET * duration (hours) * weight (70kg)
    const weight = 70; // Default weight - in production, get from user profile
    const durationHours = parseInt(formData.duration) / 60;
    const met = activity.met;
    const calculatedCalories = Math.round(met * weight * durationHours);

    setFormData(prev => ({
      ...prev,
      caloriesBurned: calculatedCalories.toString()
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.activity) {
      newErrors.activity = 'Activity type is required';
    }

    if (!formData.duration) {
      newErrors.duration = 'Duration is required';
    } else if (parseInt(formData.duration) <= 0) {
      newErrors.duration = 'Duration must be greater than 0';
    }

    if (!formData.date) {
      newErrors.date = 'Date is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      // Combine date and time
      const exerciseDateTime = new Date(`${formData.date}T${formData.time}`);

      const exerciseData = {
        activity: formData.activity,
        duration: parseInt(formData.duration),
        caloriesBurned: parseInt(formData.caloriesBurned) || 0,
        intensity: formData.intensity,
        distance: formData.distance ? parseFloat(formData.distance) : null,
        heartRate: formData.heartRate ? parseInt(formData.heartRate) : null,
        notes: formData.notes,
        date: exerciseDateTime.toISOString()
      };

      if (isEditing && editingId) {
        // Update existing log
        await exerciseLogService.updateExerciseLog(editingId, exerciseData);
        alert('Exercise log updated successfully!');
      } else {
        // Create new log
        await exerciseLogService.createExerciseLog(user.$id, exerciseData);
        alert('Exercise logged successfully!');
      }

      // Reset form and reload logs
      resetForm();
      await loadExerciseLogs(user.$id);

    } catch (error) {
      console.error('Error saving exercise log:', error);
      alert('Failed to save exercise log. Please try again.');
    }
  };

  const handleEdit = (log) => {
    const logDate = new Date(log.date);
    const dateStr = logDate.toISOString().split('T')[0];
    const timeStr = logDate.toTimeString().slice(0, 5);

    setFormData({
      activity: log.activity || '',
      duration: log.duration?.toString() || '',
      caloriesBurned: log.caloriesBurned?.toString() || '',
      intensity: log.intensity || 'moderate',
      distance: log.distance?.toString() || '',
      heartRate: log.heartRate?.toString() || '',
      notes: log.notes || '',
      date: dateStr,
      time: timeStr
    });

    setIsEditing(true);
    setEditingId(log.$id);
    setShowForm(true);
  };

  const handleDelete = async (logId) => {
    if (window.confirm('Are you sure you want to delete this exercise log?')) {
      try {
        await exerciseLogService.deleteExerciseLog(logId);
        alert('Exercise log deleted successfully!');
        await loadExerciseLogs(user.$id);
      } catch (error) {
        console.error('Error deleting exercise log:', error);
        alert('Failed to delete exercise log. Please try again.');
      }
    }
  };

  const handleQuickLog = (activityId) => {
    const activity = exerciseActivities.find(a => a.id === activityId);
    if (activity) {
      setFormData(prev => ({
        ...prev,
        activity: activityId,
        duration: '30', // Default 30 minutes
        intensity: 'moderate'
      }));
      calculateCalories();
      setShowForm(true);
    }
  };

  const resetForm = () => {
    setFormData({
      activity: '',
      duration: '',
      caloriesBurned: '',
      intensity: 'moderate',
      distance: '',
      heartRate: '',
      notes: '',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().slice(0, 5)
    });
    setErrors({});
    setShowForm(false);
    setIsEditing(false);
    setEditingId(null);
  };

  const getActivityIcon = (activityId) => {
    const activity = exerciseActivities.find(a => a.id === activityId);
    return activity ? activity.icon : '🏃';
  };

  const getActivityName = (activityId) => {
    const activity = exerciseActivities.find(a => a.id === activityId);
    return activity ? activity.name : activityId;
  };

  const getIntensityColor = (intensity) => {
    const level = intensityLevels.find(l => l.value === intensity);
    return level ? level.color : '#6B7280';
  };

  const getIntensityLabel = (intensity) => {
    const level = intensityLevels.find(l => l.value === intensity);
    return level ? level.label : intensity;
  };

  const formatDuration = (minutes) => {
    if (minutes < 60) {
      return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 
      ? `${hours}h ${remainingMinutes}m`
      : `${hours}h`;
  };

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
      }),
      time: date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      isToday: date.toDateString() === new Date().toDateString()
    };
  };

  const renderStats = () => {
    const intensityColor = getIntensityColor(stats.avgIntensity);
    const intensityLabel = getIntensityLabel(stats.avgIntensity);

    return (
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">🔥</div>
          <div className="stat-info">
            <h4>Calories Burned</h4>
            <div className="stat-value">{stats.totalCalories.toLocaleString()}</div>
            <div className="stat-label">This Week</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">⏱️</div>
          <div className="stat-info">
            <h4>Exercise Time</h4>
            <div className="stat-value">{formatDuration(stats.totalDuration)}</div>
            <div className="stat-label">This Week</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-info">
            <h4>Activities</h4>
            <div className="stat-value">{stats.totalActivities}</div>
            <div className="stat-label">This Week</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">⚡</div>
          <div className="stat-info">
            <h4>Avg Intensity</h4>
            <div className="stat-value" style={{ color: intensityColor }}>
              {intensityLabel}
            </div>
            <div className="stat-label">This Week</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">🔥</div>
          <div className="stat-info">
            <h4>Streak</h4>
            <div className="stat-value">{stats.streakDays} days</div>
            <div className="stat-label">Consecutive Days</div>
          </div>
        </div>
        
        <div className="stat-card goal-card">
          <div className="stat-icon">🎯</div>
          <div className="stat-info">
            <h4>Weekly Goal</h4>
            <div className="stat-value">{formatDuration(stats.totalDuration)} / {stats.weeklyGoal} min</div>
            <div className="stat-progress">
              <div 
                className="progress-fill" 
                style={{ width: `${stats.goalProgress}%` }}
              ></div>
            </div>
            <div className="stat-label">{Math.round(stats.goalProgress)}% Complete</div>
          </div>
        </div>
      </div>
    );
  };

  const renderQuickActions = () => {
    const popularActivities = exerciseActivities.slice(0, 6);

    return (
      <div className="quick-actions-section">
        <h3>Quick Log</h3>
        <p>Quickly log common exercises</p>
        <div className="quick-actions-grid">
          {popularActivities.map(activity => (
            <button
              key={activity.id}
              className="quick-action-btn"
              onClick={() => handleQuickLog(activity.id)}
            >
              <span className="action-icon">{activity.icon}</span>
              <span className="action-label">{activity.name}</span>
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderExerciseForm = () => (
    <div className={`exercise-form-container ${showForm ? 'active' : ''}`}>
      <div className="form-header">
        <h3>{isEditing ? 'Edit Exercise Log' : 'Log New Exercise'}</h3>
        <button className="close-form" onClick={resetForm}>×</button>
      </div>
      
      <form onSubmit={handleSubmit} className="exercise-form">
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="activity">Activity Type *</label>
            <select
              id="activity"
              name="activity"
              value={formData.activity}
              onChange={handleInputChange}
              className={`form-input ${errors.activity ? 'error' : ''}`}
            >
              <option value="">Select Activity</option>
              {exerciseActivities.map(activity => (
                <option key={activity.id} value={activity.id}>
                  {activity.icon} {activity.name}
                </option>
              ))}
            </select>
            {errors.activity && <span className="error-message">{errors.activity}</span>}
          </div>
          
          <div className="form-group">
            <label htmlFor="duration">Duration (minutes) *</label>
            <input
              type="number"
              id="duration"
              name="duration"
              value={formData.duration}
              onChange={handleInputChange}
              className={`form-input ${errors.duration ? 'error' : ''}`}
              placeholder="30"
              min="1"
              max="360"
            />
            {errors.duration && <span className="error-message">{errors.duration}</span>}
          </div>
          
          <div className="form-group">
            <label htmlFor="caloriesBurned">Calories Burned</label>
            <div className="input-with-unit">
              <input
                type="number"
                id="caloriesBurned"
                name="caloriesBurned"
                value={formData.caloriesBurned}
                onChange={handleInputChange}
                className="form-input"
                placeholder="Auto-calculated"
                min="0"
              />
              <span className="input-unit">cal</span>
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="intensity">Intensity</label>
            <select
              id="intensity"
              name="intensity"
              value={formData.intensity}
              onChange={handleInputChange}
              className="form-input"
            >
              {intensityLevels.map(level => (
                <option key={level.value} value={level.value}>
                  {level.label}
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label htmlFor="distance">Distance (km)</label>
            <div className="input-with-unit">
              <input
                type="number"
                id="distance"
                name="distance"
                value={formData.distance}
                onChange={handleInputChange}
                className="form-input"
                placeholder="0.0"
                step="0.1"
                min="0"
              />
              <span className="input-unit">km</span>
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="heartRate">Avg Heart Rate</label>
            <div className="input-with-unit">
              <input
                type="number"
                id="heartRate"
                name="heartRate"
                value={formData.heartRate}
                onChange={handleInputChange}
                className="form-input"
                placeholder="120"
                min="40"
                max="220"
              />
              <span className="input-unit">BPM</span>
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="date">Date *</label>
            <input
              type="date"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              className={`form-input ${errors.date ? 'error' : ''}`}
              max={new Date().toISOString().split('T')[0]}
            />
            {errors.date && <span className="error-message">{errors.date}</span>}
          </div>
          
          <div className="form-group">
            <label htmlFor="time">Time</label>
            <input
              type="time"
              id="time"
              name="time"
              value={formData.time}
              onChange={handleInputChange}
              className="form-input"
            />
          </div>
          
          <div className="form-group full-width">
            <label htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              className="form-textarea"
              placeholder="How did you feel? Any challenges or achievements?"
              rows="3"
            />
          </div>
        </div>
        
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={resetForm}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {isEditing ? 'Update Log' : 'Log Exercise'}
          </button>
        </div>
      </form>
    </div>
  );

  const renderExerciseCard = (log) => {
    const { date, time, isToday } = formatDateTime(log.date);
    const intensityColor = getIntensityColor(log.intensity);
    const intensityLabel = getIntensityLabel(log.intensity);
    const icon = getActivityIcon(log.activity);
    const activityName = getActivityName(log.activity);

    return (
      <div className="exercise-card" key={log.$id}>
        <div className="exercise-icon" style={{ backgroundColor: `${intensityColor}20` }}>
          {icon}
        </div>
        
        <div className="exercise-content">
          <div className="exercise-header">
            <div>
              <h4>{activityName}</h4>
              <div className="exercise-meta">
                <span className="meta-item">
                  <span className="meta-icon">⏱️</span>
                  {formatDuration(log.duration)}
                </span>
                <span className="meta-item">
                  <span className="meta-icon">🔥</span>
                  {log.caloriesBurned?.toLocaleString() || 0} cal
                </span>
                <span className="meta-item">
                  <span className="meta-icon">⚡</span>
                  <span style={{ color: intensityColor }}>{intensityLabel}</span>
                </span>
              </div>
            </div>
            <div className="exercise-date">
              <span className="date">{date}</span>
              <span className="time">{time}</span>
              {isToday && <span className="today-badge">Today</span>}
            </div>
          </div>
          
          {log.distance && (
            <div className="exercise-detail">
              <span className="detail-label">Distance:</span>
              <span className="detail-value">{log.distance} km</span>
            </div>
          )}
          
          {log.heartRate && (
            <div className="exercise-detail">
              <span className="detail-label">Heart Rate:</span>
              <span className="detail-value">{log.heartRate} BPM</span>
            </div>
          )}
          
          {log.notes && (
            <div className="exercise-notes">
              <span className="notes-label">Notes:</span>
              <p className="notes-content">{log.notes}</p>
            </div>
          )}
          
          <div className="exercise-actions">
            <button 
              className="action-btn edit"
              onClick={() => handleEdit(log)}
            >
              ✏️ Edit
            </button>
            <button 
              className="action-btn delete"
              onClick={() => handleDelete(log.$id)}
            >
              🗑️ Delete
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderCalendarView = () => {
    // Generate calendar days for current month
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();
    
    const days = [];
    
    // Add empty cells for days before month start
    for (let i = 0; i < startingDay; i++) {
      days.push(null);
    }
    
    // Add days of month
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month, i);
      const dateStr = date.toISOString().split('T')[0];
      
      // Check if there are exercises on this day
      const dayLogs = exerciseLogs.filter(log => 
        new Date(log.date).toDateString() === date.toDateString()
      );
      
      const hasExercise = dayLogs.length > 0;
      const totalDuration = dayLogs.reduce((sum, log) => sum + (log.duration || 0), 0);
      const isToday = date.toDateString() === today.toDateString();
      
      days.push({
        date: i,
        fullDate: date,
        dateStr,
        hasExercise,
        totalDuration,
        isToday,
        logs: dayLogs
      });
    }
    
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return (
      <div className="calendar-view">
        <div className="calendar-header">
          <h4>Exercise Calendar</h4>
          <span className="calendar-month">
            {today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
        </div>
        
        <div className="calendar-grid">
          {/* Day names */}
          {dayNames.map(day => (
            <div key={day} className="calendar-day-name">{day}</div>
          ))}
          
          {/* Days */}
          {days.map((day, index) => (
            <div 
              key={index} 
              className={`calendar-day ${!day ? 'empty' : ''} ${day?.isToday ? 'today' : ''} ${day?.hasExercise ? 'has-exercise' : ''}`}
              onClick={() => {
                if (day && day.logs.length > 0) {
                  // Show logs for this day
                  alert(`${day.logs.length} exercises on ${day.fullDate.toLocaleDateString()}`);
                }
              }}
            >
              {day && (
                <>
                  <span className="day-number">{day.date}</span>
                  {day.hasExercise && (
                    <div className="exercise-indicator">
                      <div className="indicator-dot"></div>
                      {day.totalDuration > 60 && (
                        <span className="duration-badge">{formatDuration(day.totalDuration)}</span>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
        
        <div className="calendar-legend">
          <div className="legend-item">
            <div className="legend-dot today"></div>
            <span>Today</span>
          </div>
          <div className="legend-item">
            <div className="legend-dot has-exercise"></div>
            <span>Exercise Day</span>
          </div>
          <div className="legend-item">
            <div className="legend-dot"></div>
            <span>No Exercise</span>
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading exercise logs...</p>
      </div>
    );
  }

  return (
    <div className="exercise-log-page">
      {/* Header */}
      <div className="exercise-header">
        <div>
          <h1>Exercise Log</h1>
          <p>Track your workouts and fitness activities</p>
        </div>
        <button 
          className="btn btn-primary new-exercise-btn"
          onClick={() => setShowForm(true)}
        >
          <span className="btn-icon">+</span>
          Log Exercise
        </button>
      </div>

      {/* Stats */}
      {renderStats()}

      {/* Quick Actions */}
      {renderQuickActions()}

      {/* Calendar View */}
      {renderCalendarView()}

      {/* Filters */}
      <div className="filters-section">
        <div className="filters">
          {filters.map(filter => (
            <button
              key={filter.id}
              className={`filter-btn ${activeFilter === filter.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(filter.id)}
            >
              <span className="filter-icon">{filter.icon}</span>
              {filter.label}
            </button>
          ))}
        </div>
        
        <div className="date-picker">
          <label htmlFor="dateFilter">Filter by Date:</label>
          <input
            type="date"
            id="dateFilter"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="date-input"
            max={new Date().toISOString().split('T')[0]}
          />
        </div>
      </div>

      {/* Exercise Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={resetForm}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            {renderExerciseForm()}
          </div>
        </div>
      )}

      {/* Exercise Logs List */}
      <div className="exercise-list">
        <div className="section-header">
          <h3>Exercise History</h3>
          <span className="total-count">{filteredLogs.length} exercises</span>
        </div>
        
        {filteredLogs.length > 0 ? (
          <div className="exercise-grid">
            {filteredLogs.map(renderExerciseCard)}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">🏃</div>
            <h3>No exercises logged yet</h3>
            <p>
              {activeFilter === 'all' 
                ? "Start your fitness journey by logging your first exercise!"
                : `No exercises found for ${activeFilter}.`
              }
            </p>
            <button 
              className="btn btn-primary"
              onClick={() => setShowForm(true)}
            >
              Log Your First Exercise
            </button>
          </div>
        )}
      </div>

      {/* Progress Footer */}
      <div className="progress-footer">
        <div className="progress-card">
          <div className="progress-icon">🎯</div>
          <div className="progress-info">
            <h4>Weekly Goal Progress</h4>
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${stats.goalProgress}%` }}
              ></div>
            </div>
            <div className="progress-text">
              <span>{formatDuration(stats.totalDuration)} / {stats.weeklyGoal} min</span>
              <span>{Math.round(stats.goalProgress)}%</span>
            </div>
          </div>
        </div>
        
        <div className="progress-card">
          <div className="progress-icon">🔥</div>
          <div className="progress-info">
            <h4>Calorie Goal</h4>
            <div className="progress-text">
              <span className="calories">{stats.totalCalories.toLocaleString()} cal</span>
              <span className="target">Target: 3,500 cal</span>
            </div>
          </div>
        </div>
        
        <div className="progress-card">
          <div className="progress-icon">📈</div>
          <div className="progress-info">
            <h4>Activity Streak</h4>
            <div className="streak-display">
              <span className="streak-days">{stats.streakDays} days</span>
              <span className="streak-label">Keep going! 🔥</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExerciseLog;