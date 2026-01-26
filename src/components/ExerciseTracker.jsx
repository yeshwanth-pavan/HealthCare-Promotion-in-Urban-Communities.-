// src/components/ExerciseTracker.js
import React, { useState, useEffect, useRef } from 'react';
import { authService, exerciseLogService } from '../appwrite/config';
import './ExerciseTracker.css';

const ExerciseTracker = () => {
  const [user, setUser] = useState(null);
  const [exerciseData, setExerciseData] = useState({
    activity: '',
    duration: '',
    intensity: 'moderate',
    caloriesBurned: '',
    distance: '',
    notes: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [isTracking, setIsTracking] = useState(false);
  const [trackingTime, setTrackingTime] = useState(0);
  const [trackingTimer, setTrackingTimer] = useState(null);
  const [recentExercises, setRecentExercises] = useState([]);
  const [weeklyStats, setWeeklyStats] = useState({
    totalMinutes: 0,
    totalCalories: 0,
    activities: 0
  });
  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [showWorkoutPlan, setShowWorkoutPlan] = useState(false);

  // Exercise activities database
  const exerciseActivities = [
    { 
      name: 'Walking', 
      icon: '🚶', 
      caloriesPerMin: 4,
      intensity: 'light',
      category: 'cardio'
    },
    { 
      name: 'Running', 
      icon: '🏃', 
      caloriesPerMin: 10,
      intensity: 'high',
      category: 'cardio'
    },
    { 
      name: 'Cycling', 
      icon: '🚴', 
      caloriesPerMin: 8,
      intensity: 'moderate',
      category: 'cardio'
    },
    { 
      name: 'Swimming', 
      icon: '🏊', 
      caloriesPerMin: 7,
      intensity: 'moderate',
      category: 'cardio'
    },
    { 
      name: 'Yoga', 
      icon: '🧘', 
      caloriesPerMin: 3,
      intensity: 'light',
      category: 'flexibility'
    },
    { 
      name: 'Weight Training', 
      icon: '🏋️', 
      caloriesPerMin: 5,
      intensity: 'moderate',
      category: 'strength'
    },
    { 
      name: 'HIIT', 
      icon: '⚡', 
      caloriesPerMin: 12,
      intensity: 'high',
      category: 'cardio'
    },
    { 
      name: 'Dancing', 
      icon: '💃', 
      caloriesPerMin: 6,
      intensity: 'moderate',
      category: 'cardio'
    },
    { 
      name: 'Hiking', 
      icon: '🥾', 
      caloriesPerMin: 5,
      intensity: 'moderate',
      category: 'outdoor'
    },
    { 
      name: 'Jump Rope', 
      icon: '🔄', 
      caloriesPerMin: 11,
      intensity: 'high',
      category: 'cardio'
    },
    { 
      name: 'Pilates', 
      icon: '🦋', 
      caloriesPerMin: 4,
      intensity: 'light',
      category: 'flexibility'
    },
    { 
      name: 'Boxing', 
      icon: '🥊', 
      caloriesPerMin: 9,
      intensity: 'high',
      category: 'strength'
    }
  ];

  const intensityLevels = [
    { value: 'light', label: 'Light', color: '#10B981', description: 'Easy pace, breathing normal' },
    { value: 'moderate', label: 'Moderate', color: '#3B82F6', description: 'Can talk but not sing' },
    { value: 'high', label: 'High', color: '#EF4444', description: 'Hard breathing, difficult to talk' }
  ];

  const workoutPlans = [
    {
      id: 1,
      name: 'Beginner Cardio',
      duration: 30,
      exercises: [
        { activity: 'Walking', duration: 10 },
        { activity: 'Jogging', duration: 10 },
        { activity: 'Walking', duration: 10 }
      ],
      calories: 250,
      icon: '🏃'
    },
    {
      id: 2,
      name: 'Full Body Strength',
      duration: 45,
      exercises: [
        { activity: 'Weight Training', duration: 15 },
        { activity: 'Bodyweight Exercises', duration: 15 },
        { activity: 'Stretching', duration: 15 }
      ],
      calories: 300,
      icon: '💪'
    },
    {
      id: 3,
      name: 'Yoga Flow',
      duration: 60,
      exercises: [
        { activity: 'Sun Salutations', duration: 20 },
        { activity: 'Standing Poses', duration: 20 },
        { activity: 'Floor Poses', duration: 20 }
      ],
      calories: 180,
      icon: '🧘'
    },
    {
      id: 4,
      name: 'HIIT Burn',
      duration: 20,
      exercises: [
        { activity: 'Jumping Jacks', duration: 5 },
        { activity: 'Burpees', duration: 5 },
        { activity: 'Mountain Climbers', duration: 5 },
        { activity: 'Rest', duration: 5 }
      ],
      calories: 240,
      icon: '⚡'
    }
  ];

  useEffect(() => {
    loadUser();
    loadRecentExercises();
    calculateWeeklyStats();
  }, []);

  useEffect(() => {
    // Auto-calculate calories when activity or duration changes
    if (exerciseData.activity && exerciseData.duration) {
      const selectedActivity = exerciseActivities.find(a => a.name === exerciseData.activity);
      if (selectedActivity) {
        const intensityMultiplier = {
          light: 0.8,
          moderate: 1,
          high: 1.2
        };
        
        const baseCalories = selectedActivity.caloriesPerMin * parseInt(exerciseData.duration);
        const adjustedCalories = Math.round(baseCalories * intensityMultiplier[exerciseData.intensity]);
        
        setExerciseData(prev => ({
          ...prev,
          caloriesBurned: adjustedCalories.toString()
        }));
      }
    }
  }, [exerciseData.activity, exerciseData.duration, exerciseData.intensity]);

  const loadUser = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const loadRecentExercises = async () => {
    if (!user) return;
    try {
      const response = await exerciseLogService.getUserExerciseLogs(user.$id);
      setRecentExercises(response.documents.slice(0, 10));
    } catch (error) {
      console.error('Error loading exercises:', error);
    }
  };

  const calculateWeeklyStats = async () => {
    if (!user) return;
    
    try {
      const today = new Date();
      const weekAgo = new Date(today);
      weekAgo.setDate(today.getDate() - 7);
      
      const response = await exerciseLogService.getUserExerciseLogs(user.$id);
      const weeklyExercises = response.documents.filter(exercise => {
        const exerciseDate = new Date(exercise.date || exercise.createdAt);
        return exerciseDate >= weekAgo;
      });

      const stats = weeklyExercises.reduce((acc, exercise) => ({
        totalMinutes: acc.totalMinutes + (parseInt(exercise.duration) || 0),
        totalCalories: acc.totalCalories + (parseInt(exercise.caloriesBurned) || 0),
        activities: acc.activities + 1
      }), { totalMinutes: 0, totalCalories: 0, activities: 0 });

      setWeeklyStats(stats);
    } catch (error) {
      console.error('Error calculating stats:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setExerciseData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleActivitySelect = (activity) => {
    setExerciseData(prev => ({
      ...prev,
      activity: activity.name
    }));
  };

  const handleIntensitySelect = (intensity) => {
    setExerciseData(prev => ({
      ...prev,
      intensity
    }));
  };

  const startTracking = () => {
    if (!exerciseData.activity) {
      alert('Please select an activity first');
      return;
    }

    setIsTracking(true);
    setTrackingTime(0);
    
    const timer = setInterval(() => {
      setTrackingTime(prev => {
        const newTime = prev + 1;
        
        // Update duration in form
        setExerciseData(prevData => ({
          ...prevData,
          duration: newTime.toString()
        }));
        
        return newTime;
      });
    }, 1000); // Update every second

    setTrackingTimer(timer);
  };

  const stopTracking = () => {
    if (trackingTimer) {
      clearInterval(trackingTimer);
      setTrackingTimer(null);
    }
    setIsTracking(false);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!user) {
      alert('Please log in to track exercise');
      return;
    }

    if (!exerciseData.activity.trim()) {
      alert('Please select an activity');
      return;
    }

    if (!exerciseData.duration || parseInt(exerciseData.duration) <= 0) {
      alert('Please enter a valid duration');
      return;
    }

    try {
      await exerciseLogService.createExerciseLog(user.$id, {
        activity: exerciseData.activity,
        duration: parseInt(exerciseData.duration),
        intensity: exerciseData.intensity,
        caloriesBurned: parseInt(exerciseData.caloriesBurned) || 0,
        distance: exerciseData.distance ? parseFloat(exerciseData.distance) : null,
        notes: exerciseData.notes,
        date: exerciseData.date
      });

      // Reset form
      setExerciseData({
        activity: '',
        duration: '',
        intensity: 'moderate',
        caloriesBurned: '',
        distance: '',
        notes: '',
        date: new Date().toISOString().split('T')[0]
      });

      if (isTracking) {
        stopTracking();
      }

      // Reload data
      await loadRecentExercises();
      await calculateWeeklyStats();

      // Show success message
      showSuccessMessage();

    } catch (error) {
      console.error('Error logging exercise:', error);
      alert('Error logging exercise. Please try again.');
    }
  };

  const showSuccessMessage = () => {
    const message = document.createElement('div');
    message.className = 'exercise-success-message';
    message.innerHTML = `
      <div class="success-content">
        <span class="success-icon">🏆</span>
        <div>
          <h4>Workout Logged Successfully!</h4>
          <p>Great job staying active today!</p>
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

  const selectWorkoutPlan = (plan) => {
    setWorkoutPlan(plan);
    setShowWorkoutPlan(true);
    
    // Auto-fill form with plan details
    setExerciseData(prev => ({
      ...prev,
      activity: plan.exercises[0].activity,
      duration: plan.duration.toString(),
      caloriesBurned: plan.calories.toString()
    }));
  };

  const getActivityIcon = (activityName) => {
    const activity = exerciseActivities.find(a => a.name === activityName);
    return activity ? activity.icon : '🏃';
  };

  const getCategoryExercises = (category) => {
    return exerciseActivities.filter(activity => activity.category === category);
  };

  const categories = ['cardio', 'strength', 'flexibility', 'outdoor'];

  return (
    <div className="exercise-tracker-container">
      {/* Header */}
      <div className="exercise-header">
        <h2>
          <span className="header-icon">🏃</span>
          Exercise Tracker
        </h2>
        <p className="header-subtitle">
          Track your workouts, monitor progress, and stay motivated
        </p>
      </div>

      <div className="exercise-content">
        {/* Left Column: Stats & Recent */}
        <div className="left-column">
          {/* Weekly Stats */}
          <div className="stats-section">
            <h3>
              <span className="section-icon">📊</span>
              This Week's Summary
            </h3>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">⏱️</div>
                <div className="stat-content">
                  <div className="stat-value">{weeklyStats.totalMinutes}</div>
                  <div className="stat-label">Minutes</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">🔥</div>
                <div className="stat-content">
                  <div className="stat-value">{weeklyStats.totalCalories}</div>
                  <div className="stat-label">Calories Burned</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">📅</div>
                <div className="stat-content">
                  <div className="stat-value">{weeklyStats.activities}</div>
                  <div className="stat-label">Workouts</div>
                </div>
              </div>
            </div>

            {/* Activity Distribution */}
            <div className="activity-distribution">
              <h4>Activity Breakdown</h4>
              <div className="distribution-bars">
                {categories.map(category => {
                  const categoryExercises = recentExercises.filter(
                    ex => exerciseActivities.find(a => a.name === ex.activity)?.category === category
                  );
                  const percentage = recentExercises.length > 0 
                    ? Math.round((categoryExercises.length / recentExercises.length) * 100)
                    : 0;
                  
                  return (
                    <div key={category} className="distribution-bar">
                      <div className="bar-label">{category}</div>
                      <div className="bar-container">
                        <div 
                          className="bar-fill"
                          style={{ width: `${percentage}%` }}
                          data-percentage={percentage}
                        ></div>
                      </div>
                      <div className="bar-value">{percentage}%</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Exercises */}
          <div className="recent-exercises">
            <h3>
              <span className="section-icon">🕒</span>
              Recent Workouts
            </h3>
            {recentExercises.length > 0 ? (
              <div className="exercises-list">
                {recentExercises.map((exercise, index) => (
                  <div key={index} className="exercise-item">
                    <div className="exercise-icon">
                      {getActivityIcon(exercise.activity)}
                    </div>
                    <div className="exercise-details">
                      <div className="exercise-name">{exercise.activity}</div>
                      <div className="exercise-meta">
                        <span className="duration">{exercise.duration} min</span>
                        <span className="separator">•</span>
                        <span className="calories">{exercise.caloriesBurned} cal</span>
                      </div>
                      <div className="exercise-date">
                        {new Date(exercise.date || exercise.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className={`intensity-badge ${exercise.intensity}`}>
                      {exercise.intensity}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">🏃</div>
                <p>No workouts logged yet</p>
                <p className="empty-hint">Start tracking your first workout!</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Log Exercise & Workout Plans */}
        <div className="right-column">
          {/* Log Exercise Form */}
          <div className="log-exercise-section">
            <h3>
              <span className="section-icon">📝</span>
              Log New Exercise
            </h3>

            {/* Live Tracker */}
            {isTracking && (
              <div className="live-tracker">
                <div className="tracker-header">
                  <h4>Live Tracking Active</h4>
                  <span className="tracking-indicator">
                    <span className="pulse-dot"></span>
                    Recording
                  </span>
                </div>
                <div className="tracker-timer">
                  <div className="timer-display">
                    {formatTime(trackingTime)}
                  </div>
                  <div className="timer-label">Duration</div>
                </div>
                <button className="stop-tracking-btn" onClick={stopTracking}>
                  <span className="stop-icon">⏹️</span>
                  Stop Tracking
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Activity Selection */}
              <div className="form-section">
                <h4>Select Activity</h4>
                <div className="activity-categories">
                  {categories.map(category => (
                    <div key={category} className="category-section">
                      <h5 className="category-title">{category.charAt(0).toUpperCase() + category.slice(1)}</h5>
                      <div className="activity-grid">
                        {getCategoryExercises(category).map((activity, index) => (
                          <button
                            key={index}
                            type="button"
                            className={`activity-card ${exerciseData.activity === activity.name ? 'selected' : ''}`}
                            onClick={() => handleActivitySelect(activity)}
                          >
                            <span className="activity-icon">{activity.icon}</span>
                            <span className="activity-name">{activity.name}</span>
                            <span className="activity-calories">{activity.caloriesPerMin} cal/min</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Duration & Intensity */}
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="duration">
                    <span className="label-icon">⏱️</span>
                    Duration (minutes)
                  </label>
                  <div className="duration-input">
                    <input
                      type="number"
                      id="duration"
                      name="duration"
                      value={exerciseData.duration}
                      onChange={handleInputChange}
                      min="1"
                      max="300"
                      placeholder="e.g., 30"
                      required
                    />
                    <button 
                      type="button"
                      className={`track-btn ${isTracking ? 'tracking' : ''}`}
                      onClick={isTracking ? stopTracking : startTracking}
                    >
                      {isTracking ? '⏹️ Stop' : '▶️ Start Live Track'}
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label>
                    <span className="label-icon">📈</span>
                    Intensity Level
                  </label>
                  <div className="intensity-buttons">
                    {intensityLevels.map((level) => (
                      <button
                        key={level.value}
                        type="button"
                        className={`intensity-btn ${exerciseData.intensity === level.value ? 'active' : ''}`}
                        style={{ '--intensity-color': level.color }}
                        onClick={() => handleIntensitySelect(level.value)}
                      >
                        <div className="intensity-dot" style={{ backgroundColor: level.color }}></div>
                        <span className="intensity-label">{level.label}</span>
                        <span className="intensity-desc">{level.description}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Calories & Distance */}
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="caloriesBurned">
                    <span className="label-icon">🔥</span>
                    Calories Burned
                  </label>
                  <div className="calories-display">
                    <input
                      type="number"
                      id="caloriesBurned"
                      name="caloriesBurned"
                      value={exerciseData.caloriesBurned}
                      onChange={handleInputChange}
                      placeholder="Auto-calculated"
                    />
                    <span className="calories-unit">cal</span>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="distance">
                    <span className="label-icon">📏</span>
                    Distance (optional)
                  </label>
                  <div className="distance-input">
                    <input
                      type="number"
                      id="distance"
                      name="distance"
                      value={exerciseData.distance}
                      onChange={handleInputChange}
                      step="0.1"
                      placeholder="e.g., 5.2"
                    />
                    <span className="distance-unit">km</span>
                  </div>
                </div>
              </div>

              {/* Date & Notes */}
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
                    value={exerciseData.date}
                    onChange={handleInputChange}
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="notes">
                  <span className="label-icon">📝</span>
                  Notes (optional)
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  value={exerciseData.notes}
                  onChange={handleInputChange}
                  placeholder="Add notes about your workout, how you felt, equipment used..."
                  rows="3"
                />
              </div>

              {/* Summary Preview */}
              <div className="summary-preview">
                <h4>Workout Summary</h4>
                <div className="preview-content">
                  {exerciseData.activity ? (
                    <>
                      <div className="preview-activity">
                        <span className="preview-icon">{getActivityIcon(exerciseData.activity)}</span>
                        <div>
                          <div className="preview-name">{exerciseData.activity}</div>
                          <div className="preview-details">
                            {exerciseData.duration} min • {exerciseData.caloriesBurned || '0'} calories
                          </div>
                        </div>
                      </div>
                      {exerciseData.notes && (
                        <div className="preview-notes">
                          <strong>Notes:</strong> {exerciseData.notes}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="preview-empty">
                      <span className="empty-icon">🏃</span>
                      <p>Select an activity to see preview</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <button type="submit" className="submit-exercise-btn">
                <span className="btn-icon">✅</span>
                Log Exercise
              </button>
            </form>
          </div>

          {/* Workout Plans */}
          <div className="workout-plans-section">
            <h3>
              <span className="section-icon">💪</span>
              Quick Workout Plans
            </h3>
            <p className="section-description">
              Choose a pre-made workout plan to get started quickly
            </p>
            
            <div className="workout-plans-grid">
              {workoutPlans.map(plan => (
                <div 
                  key={plan.id} 
                  className="workout-plan-card"
                  onClick={() => selectWorkoutPlan(plan)}
                >
                  <div className="plan-icon">{plan.icon}</div>
                  <div className="plan-content">
                    <h4 className="plan-name">{plan.name}</h4>
                    <div className="plan-details">
                      <span className="plan-duration">{plan.duration} min</span>
                      <span className="plan-separator">•</span>
                      <span className="plan-calories">{plan.calories} cal</span>
                    </div>
                    <div className="plan-exercises">
                      {plan.exercises.map((ex, idx) => (
                        <span key={idx} className="exercise-tag">
                          {ex.activity}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button className="select-plan-btn">
                    Select →
                  </button>
                </div>
              ))}
            </div>

            {/* Workout Plan Details Modal */}
            {showWorkoutPlan && workoutPlan && (
              <div className="workout-plan-modal">
                <div className="modal-overlay" onClick={() => setShowWorkoutPlan(false)}></div>
                <div className="modal-content">
                  <div className="modal-header">
                    <h3>{workoutPlan.name}</h3>
                    <button 
                      className="close-modal"
                      onClick={() => setShowWorkoutPlan(false)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="modal-body">
                    <div className="plan-summary">
                      <div className="summary-item">
                        <div className="summary-icon">⏱️</div>
                        <div>
                          <div className="summary-label">Duration</div>
                          <div className="summary-value">{workoutPlan.duration} minutes</div>
                        </div>
                      </div>
                      <div className="summary-item">
                        <div className="summary-icon">🔥</div>
                        <div>
                          <div className="summary-label">Calories</div>
                          <div className="summary-value">{workoutPlan.calories} cal</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="plan-exercises-detail">
                      <h4>Workout Routine</h4>
                      <div className="exercises-timeline">
                        {workoutPlan.exercises.map((exercise, index) => (
                          <div key={index} className="timeline-item">
                            <div className="timeline-number">{index + 1}</div>
                            <div className="timeline-content">
                              <div className="timeline-activity">{exercise.activity}</div>
                              <div className="timeline-duration">{exercise.duration} minutes</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <button 
                      className="start-plan-btn"
                      onClick={() => {
                        setShowWorkoutPlan(false);
                        startTracking();
                      }}
                    >
                      <span className="start-icon">▶️</span>
                      Start This Workout
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Motivation Section */}
      <div className="motivation-section">
        <h3>
          <span className="section-icon">🌟</span>
          Daily Motivation
        </h3>
        <div className="motivation-cards">
          <div className="motivation-card">
            <div className="motivation-icon">💪</div>
            <div className="motivation-content">
              <h4>Consistency is Key</h4>
              <p>Aim for at least 150 minutes of moderate exercise per week</p>
            </div>
          </div>
          <div className="motivation-card">
            <div className="motivation-icon">🎯</div>
            <div className="motivation-content">
              <h4>Track Your Progress</h4>
              <p>Regular tracking helps you stay accountable and motivated</p>
            </div>
          </div>
          <div className="motivation-card">
            <div className="motivation-icon">❤️</div>
            <div className="motivation-content">
              <h4>Health Benefits</h4>
              <p>Exercise improves mood, energy levels, and overall health</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExerciseTracker;