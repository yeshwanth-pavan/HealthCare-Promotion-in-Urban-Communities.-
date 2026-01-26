import React, { Component } from 'react';
import { databases, account, ID } from '../appwrite/config';
import './DashboardHome.css';

class DashboardHome extends Component {
  constructor(props) {
    super(props);
    this.state = {
      user: null,
      userProfile: null,
      healthData: {},
      isLoading: true,
      activeTab: 'overview',
      quickStats: {
        steps: 0,
        calories: 0,
        heartRate: 0,
        sleepHours: 0,
        waterIntake: 0,
        weight: 0,
        bmi: 0
      },
      recentFoodLogs: [],
      recentExerciseLogs: [],
      upcomingAppointments: [],
      notifications: [],
      reminders: [],
      weeklyProgress: {}
    };
  }

  async componentDidMount() {
    await this.fetchUserData();
    await this.fetchUserProfile();
    await this.fetchHealthData();
    await this.fetchRecentData();
    this.setupRealTimeUpdates();
  }

  fetchUserData = async () => {
    try {
      const user = await account.get();
      this.setState({ user });
    } catch (error) {
      console.error('Error fetching user:', error);
      // Redirect to login if not authenticated
      window.location.href = '/login';
    }
  };

  fetchUserProfile = async () => {
    try {
      // Fetch user profile from user_profiles collection
      const response = await databases.listDocuments(
        'health_db', // Your DB_ID
        'user_profiles', // Your COLLECTION_ID
        []
      );

      if (response.documents.length > 0) {
        const userProfile = response.documents.find(doc => doc.userId === this.state.user?.$id);
        this.setState({ userProfile });
        
        // Calculate BMI from profile data
        if (userProfile) {
          this.calculateAndSetBMI(userProfile);
        }
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  calculateAndSetBMI = (userProfile) => {
    if (userProfile.height && userProfile.weight) {
      const heightInMeters = userProfile.height / 100;
      const bmi = (userProfile.weight / (heightInMeters * heightInMeters)).toFixed(1);
      this.setState(prevState => ({
        quickStats: {
          ...prevState.quickStats,
          weight: userProfile.weight,
          bmi: parseFloat(bmi)
        }
      }));
    }
  };

  fetchHealthData = async () => {
    try {
      // Fetch food logs
      const foodResponse = await databases.listDocuments(
        'health_db',
        'food_logs',
        []
      );

      // Fetch exercise logs
      const exerciseResponse = await databases.listDocuments(
        'health_db',
        'exercise_logs',
        []
      );

      // Fetch appointments
      const appointmentResponse = await databases.listDocuments(
        'health_db',
        'appointments',
        []
      );

      // Calculate daily stats
      const today = new Date().toISOString().split('T')[0];
      const todaysFood = foodResponse.documents.filter(doc => 
        doc.userId === this.state.user?.$id && 
        doc.createdAt && 
        doc.createdAt.split('T')[0] === today
      );

      const todaysExercise = exerciseResponse.documents.filter(doc =>
        doc.userId === this.state.user?.$id &&
        doc.createdAt &&
        doc.createdAt.split('T')[0] === today
      );

      // Calculate totals
      const caloriesConsumed = todaysFood.reduce((sum, food) => sum + (food.calories || 0), 0);
      const caloriesBurned = todaysExercise.reduce((sum, exercise) => sum + (exercise.caloriesBurned || 0), 0);
      const totalSteps = todaysExercise.reduce((sum, exercise) => {
        if (exercise.activity?.toLowerCase().includes('walk')) {
          return sum + (exercise.duration || 0) * 100; // Approximate steps per minute
        }
        return sum;
      }, 0);

      this.setState(prevState => ({
        quickStats: {
          ...prevState.quickStats,
          steps: totalSteps,
          calories: caloriesBurned,
          caloriesConsumed: caloriesConsumed
        },
        recentFoodLogs: todaysFood.slice(0, 3),
        recentExerciseLogs: todaysExercise.slice(0, 3),
        upcomingAppointments: appointmentResponse.documents
          .filter(doc => doc.userId === this.state.user?.$id)
          .sort((a, b) => new Date(a.date) - new Date(b.date))
          .slice(0, 3)
      }));

    } catch (error) {
      console.error('Error fetching health data:', error);
    } finally {
      this.setState({ isLoading: false });
    }
  };

  fetchRecentData = async () => {
    // Mock recent data for demonstration
    const mockNotifications = [
      { id: 1, type: 'reminder', title: 'Water Reminder', message: 'Time to drink water', time: '10 min ago', read: false },
      { id: 2, type: 'achievement', title: 'Goal Achieved!', message: 'You completed 5 workouts this week', time: '2 hours ago', read: true },
      { id: 3, type: 'alert', title: 'Healthy Eating', message: 'Keep up the good work with your diet', time: '1 day ago', read: true }
    ];

    const mockReminders = [
      { id: 1, title: 'Morning Walk', time: '7:00 AM', completed: true },
      { id: 2, title: 'Breakfast', time: '8:30 AM', completed: true },
      { id: 3, title: 'Lunch', time: '1:00 PM', completed: false },
      { id: 4, title: 'Evening Workout', time: '6:00 PM', completed: false }
    ];

    const weeklyProgress = {
      steps: 75,
      nutrition: 85,
      exercise: 65,
      water: 90
    };

    this.setState({
      notifications: mockNotifications,
      reminders: mockReminders,
      weeklyProgress
    });
  };

  setupRealTimeUpdates = () => {
    // Setup real-time listeners for Appwrite
    this.subscribeToFoodLogs();
    this.subscribeToExerciseLogs();
  };

  subscribeToFoodLogs = () => {
    // Subscribe to real-time updates for food logs
    const userId = this.state.user?.$id;
    if (userId) {
      // In real implementation, use Appwrite's real-time feature
      // This is a simulation
      this.foodInterval = setInterval(() => {
        this.updateLiveStats();
      }, 60000); // Update every minute
    }
  };

  subscribeToExerciseLogs = () => {
    // Similar subscription for exercise logs
  };

  updateLiveStats = () => {
    // Simulate real-time updates
    this.setState(prevState => ({
      quickStats: {
        ...prevState.quickStats,
        steps: prevState.quickStats.steps + Math.floor(Math.random() * 100),
        heartRate: 70 + Math.floor(Math.random() * 15)
      }
    }));
  };

  getBMICategory = (bmi) => {
    if (!bmi) return { label: 'N/A', color: '#6B7280', class: 'na' };
    if (bmi < 18.5) return { label: 'Underweight', color: '#3B82F6', class: 'underweight' };
    if (bmi < 25) return { label: 'Healthy', color: '#10B981', class: 'healthy' };
    if (bmi < 30) return { label: 'Overweight', color: '#F59E0B', class: 'overweight' };
    return { label: 'Obese', color: '#EF4444', class: 'obese' };
  };

  handleTabChange = (tab) => {
    this.setState({ activeTab: tab });
  };

  handleLogFood = () => {
    // Navigate to food logging page
    window.location.href = '/food-log';
  };

  handleLogExercise = () => {
    // Navigate to exercise logging page
    window.location.href = '/exercise-log';
  };

  handleViewAppointments = () => {
    // Navigate to appointments page
    window.location.href = '/appointments';
  };

  markNotificationAsRead = (id) => {
    this.setState(prevState => ({
      notifications: prevState.notifications.map(notif => 
        notif.id === id ? { ...notif, read: true } : notif
      )
    }));
  };

  toggleReminder = (id) => {
    this.setState(prevState => ({
      reminders: prevState.reminders.map(reminder =>
        reminder.id === id ? { ...reminder, completed: !reminder.completed } : reminder
      )
    }));
  };

  componentWillUnmount() {
    if (this.foodInterval) {
      clearInterval(this.foodInterval);
    }
  }

  renderWelcomeSection = () => {
    const { user, userProfile, quickStats } = this.state;
    const bmiCategory = this.getBMICategory(quickStats.bmi);
    const currentHour = new Date().getHours();
    let greeting = 'Good evening';

    if (currentHour < 12) greeting = 'Good morning';
    else if (currentHour < 18) greeting = 'Good afternoon';

    return (
      <div className="welcome-section">
        <div className="welcome-header">
          <div>
            <h1>{greeting}, {user?.name || userProfile?.name || 'User'}! 👋</h1>
            <p className="welcome-subtitle">Track your health journey and stay on top of your goals</p>
          </div>
          <div className="date-display">
            <span className="current-date">{new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}</span>
          </div>
        </div>

        <div className="health-status-cards">
          <div className="health-status-card bmi-card">
            <div className="bmi-value-display">
              <span className="bmi-label">BMI</span>
              <span className="bmi-number">{quickStats.bmi || '--'}</span>
              <span className={`bmi-category ${bmiCategory.class}`}>
                {bmiCategory.label}
              </span>
            </div>
            <div className="bmi-progress">
              <div className="bmi-scale">
                {[16, 18.5, 25, 30, 40].map((point, index) => (
                  <div key={index} className="scale-point">
                    <span>{point}</span>
                  </div>
                ))}
              </div>
              <div className="bmi-indicator" style={{ 
                left: quickStats.bmi ? `${Math.min(Math.max((quickStats.bmi - 16) / 24 * 100, 0), 100)}%` : '50%' 
              }}>
                <div className="indicator-dot"></div>
              </div>
            </div>
          </div>

          <div className="health-status-card goal-card">
            <h3>Today's Goals</h3>
            <div className="goal-progress">
              <div className="goal-item">
                <span className="goal-label">Steps</span>
                <div className="goal-bar">
                  <div 
                    className="goal-fill steps"
                    style={{ width: `${Math.min((quickStats.steps / 10000) * 100, 100)}%` }}
                  ></div>
                </div>
                <span className="goal-value">{quickStats.steps.toLocaleString()} / 10,000</span>
              </div>
              <div className="goal-item">
                <span className="goal-label">Water</span>
                <div className="goal-bar">
                  <div 
                    className="goal-fill water"
                    style={{ width: `${Math.min((quickStats.waterIntake / 3) * 100, 100)}%` }}
                  ></div>
                </div>
                <span className="goal-value">{quickStats.waterIntake.toFixed(1)}L / 3L</span>
              </div>
              <div className="goal-item">
                <span className="goal-label">Calories</span>
                <div className="goal-bar">
                  <div 
                    className="goal-fill calories"
                    style={{ width: `${Math.min((quickStats.calories / 500) * 100, 100)}%` }}
                  ></div>
                </div>
                <span className="goal-value">{quickStats.calories} / 500</span>
              </div>
            </div>
          </div>

          <div className="health-status-card vital-card">
            <h3>Health Stats</h3>
            <div className="vital-readings">
              <div className="vital-item">
                <span className="vital-icon">❤️</span>
                <div className="vital-info">
                  <span className="vital-value">{quickStats.heartRate || 72} BPM</span>
                  <span className="vital-label">Heart Rate</span>
                </div>
              </div>
              <div className="vital-item">
                <span className="vital-icon">⚖️</span>
                <div className="vital-info">
                  <span className="vital-value">{quickStats.weight || userProfile?.weight || '--'} kg</span>
                  <span className="vital-label">Weight</span>
                </div>
              </div>
              <div className="vital-item">
                <span className="vital-icon">📏</span>
                <div className="vital-info">
                  <span className="vital-value">{userProfile?.height || '--'} cm</span>
                  <span className="vital-label">Height</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  renderQuickActions = () => {
    const quickActions = [
      { id: 1, icon: '🥗', label: 'Log Food', action: this.handleLogFood, color: '#10B981' },
      { id: 2, icon: '🏃', label: 'Log Exercise', action: this.handleLogExercise, color: '#3B82F6' },
      { id: 3, icon: '💧', label: 'Log Water', action: () => this.setState({ activeTab: 'water' }), color: '#06B6D4' },
      { id: 4, icon: '🏥', label: 'Appointments', action: this.handleViewAppointments, color: '#8B5CF6' },
      { id: 5, icon: '📊', label: 'Reports', action: () => this.setState({ activeTab: 'reports' }), color: '#F59E0B' },
      { id: 6, icon: '💬', label: 'Chatbot', action: () => window.location.href = '/chatbot', color: '#EC4899' }
    ];

    return (
      <div className="quick-actions-section">
        <h2>Quick Actions</h2>
        <div className="quick-actions-grid">
          {quickActions.map(action => (
            <button
              key={action.id}
              className="quick-action-btn"
              onClick={action.action}
              style={{ '--action-color': action.color }}
            >
              <span className="action-icon">{action.icon}</span>
              <span className="action-label">{action.label}</span>
            </button>
          ))}
        </div>
      </div>
    );
  };

  renderRecentActivities = () => {
    const { recentFoodLogs, recentExerciseLogs } = this.state;

    return (
      <div className="recent-activities-section">
        <div className="section-header">
          <h2>Today's Activities</h2>
          <div className="activity-tabs">
            <button className="activity-tab active">Food</button>
            <button className="activity-tab">Exercise</button>
          </div>
        </div>
        
        <div className="activities-list">
          {recentFoodLogs.length > 0 ? (
            recentFoodLogs.map((food, index) => (
              <div key={index} className="activity-item">
                <div className="activity-icon">🥗</div>
                <div className="activity-details">
                  <h4>{food.foodName || 'Food Item'}</h4>
                  <p>{food.calories || 0} calories</p>
                  <span className="activity-time">
                    {food.createdAt ? new Date(food.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently'}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state">
              <p>No food logged today</p>
              <button onClick={this.handleLogFood} className="empty-state-btn">Log your first meal</button>
            </div>
          )}
        </div>
      </div>
    );
  };

  renderUpcomingAppointments = () => {
    const { upcomingAppointments } = this.state;

    return (
      <div className="appointments-section">
        <div className="section-header">
          <h2>Upcoming Appointments</h2>
          <button onClick={this.handleViewAppointments} className="view-all-btn">
            View All
          </button>
        </div>
        
        <div className="appointments-list">
          {upcomingAppointments.length > 0 ? (
            upcomingAppointments.map((appointment, index) => (
              <div key={index} className="appointment-item">
                <div className="appointment-icon">🏥</div>
                <div className="appointment-details">
                  <h4>{appointment.doctorName || 'Doctor Appointment'}</h4>
                  <p>{appointment.notes || 'Regular check-up'}</p>
                  <span className="appointment-time">
                    {appointment.date ? new Date(appointment.date).toLocaleDateString() : 'Date not set'}
                  </span>
                </div>
                <button className="appointment-action">View</button>
              </div>
            ))
          ) : (
            <div className="empty-state">
              <p>No upcoming appointments</p>
              <button onClick={this.handleViewAppointments} className="empty-state-btn">Schedule Appointment</button>
            </div>
          )}
        </div>
      </div>
    );
  };

  renderNotifications = () => {
    const { notifications } = this.state;
    const unreadCount = notifications.filter(n => !n.read).length;

    return (
      <div className="notifications-section">
        <div className="section-header">
          <h2>Notifications {unreadCount > 0 && <span className="badge">{unreadCount}</span>}</h2>
          <button className="mark-all-read" onClick={() => this.markAllAsRead()}>
            Mark all read
          </button>
        </div>
        
        <div className="notifications-list">
          {notifications.slice(0, 3).map(notification => (
            <div 
              key={notification.id} 
              className={`notification-item ${notification.read ? 'read' : 'unread'}`}
              onClick={() => this.markNotificationAsRead(notification.id)}
            >
              <div className="notification-icon">
                {notification.type === 'reminder' && '🔔'}
                {notification.type === 'achievement' && '🏆'}
                {notification.type === 'alert' && '⚠️'}
              </div>
              <div className="notification-content">
                <h4>{notification.title}</h4>
                <p>{notification.message}</p>
                <span className="notification-time">{notification.time}</span>
              </div>
              {!notification.read && <div className="unread-dot"></div>}
            </div>
          ))}
        </div>
      </div>
    );
  };

  renderReminders = () => {
    const { reminders } = this.state;

    return (
      <div className="reminders-section">
        <h2>Today's Reminders</h2>
        <div className="reminders-list">
          {reminders.map(reminder => (
            <div key={reminder.id} className="reminder-item">
              <label className="reminder-checkbox">
                <input
                  type="checkbox"
                  checked={reminder.completed}
                  onChange={() => this.toggleReminder(reminder.id)}
                />
                <span className="checkmark"></span>
              </label>
              <div className="reminder-content">
                <h4 className={reminder.completed ? 'completed' : ''}>{reminder.title}</h4>
                <span className="reminder-time">{reminder.time}</span>
              </div>
              <button className="reminder-snooze">Snooze</button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  renderWeeklyProgress = () => {
    const { weeklyProgress } = this.state;

    return (
      <div className="weekly-progress-section">
        <h2>Weekly Progress</h2>
        <div className="progress-circles">
          {Object.entries(weeklyProgress).map(([key, value]) => (
            <div key={key} className="progress-circle-container">
              <div className="progress-circle">
                <svg width="70" height="70" viewBox="0 0 70 70">
                  <circle cx="35" cy="35" r="30" className="progress-bg"></circle>
                  <circle 
                    cx="35" 
                    cy="35" 
                    r="30" 
                    className={`progress-fill progress-${key}`}
                    style={{
                      strokeDasharray: `${2 * Math.PI * 30}`,
                      strokeDashoffset: `${2 * Math.PI * 30 * (1 - value / 100)}`
                    }}
                  ></circle>
                </svg>
                <span className="progress-value">{value}%</span>
              </div>
              <span className="progress-label">
                {key.charAt(0).toUpperCase() + key.slice(1)}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  markAllAsRead = () => {
    this.setState(prevState => ({
      notifications: prevState.notifications.map(notif => ({ ...notif, read: true }))
    }));
  };

  render() {
    const { isLoading, activeTab, user } = this.state;

    if (isLoading) {
      return (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading your health dashboard...</p>
        </div>
      );
    }

    return (
      <div className="dashboard-home">
        {/* Navigation */}
        {/* <nav className="dashboard-nav">
          <div className="nav-brand">
            <span className="nav-icon">🏥</span>
            <span className="nav-title">HealthTrack Pro</span>
          </div>
          
          <div className="nav-tabs">
            {['overview', 'nutrition', 'fitness', 'health', 'reports', 'profile'].map(tab => (
              <button
                key={tab}
                className={`nav-tab ${activeTab === tab ? 'active' : ''}`}
                onClick={() => this.handleTabChange(tab)}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
          
          <div className="nav-actions">
            <button className="nav-btn notification-btn">
              🔔
              {this.state.notifications.filter(n => !n.read).length > 0 && (
                <span className="notification-count">
                  {this.state.notifications.filter(n => !n.read).length}
                </span>
              )}
            </button>
            <div className="user-profile">
              <div className="profile-avatar">
                {user?.name?.charAt(0) || 'U'}
              </div>
              <span className="profile-name">{user?.name || 'User'}</span>
            </div>
          </div>
        </nav> */}

        {/* Main Content */}
        <main className="dashboard-main">
          {activeTab === 'overview' && (
            <>
              {this.renderWelcomeSection()}
              {this.renderQuickActions()}
              
              <div className="dashboard-grid">
                <div className="grid-column">
                  {this.renderRecentActivities()}
                  {this.renderUpcomingAppointments()}
                </div>
                
                <div className="grid-column">
                  {this.renderNotifications()}
                  {this.renderReminders()}
                  {this.renderWeeklyProgress()}
                </div>
              </div>
            </>
          )}

          {activeTab === 'nutrition' && (
            <div className="tab-content">
              <h1>Nutrition Dashboard</h1>
              <p>Track your meals, calories, and nutrition intake.</p>
            </div>
          )}

          {activeTab === 'fitness' && (
            <div className="tab-content">
              <h1>Fitness Tracking</h1>
              <p>Monitor workouts, steps, and physical activity.</p>
            </div>
          )}

          {activeTab === 'health' && (
            <div className="tab-content">
              <h1>Health Metrics</h1>
              <p>Track vital signs and health measurements.</p>
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="tab-content">
              <h1>Health Reports</h1>
              <p>View detailed analytics and progress reports.</p>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="tab-content">
              <h1>Profile Settings</h1>
              <p>Manage your profile and health preferences.</p>
            </div>
          )}
        </main>

        {/* Bottom Navigation for Mobile */}
        <div className="mobile-bottom-nav">
          {['overview', 'nutrition', 'fitness', 'profile'].map(tab => (
            <button
              key={tab}
              className={`mobile-nav-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => this.handleTabChange(tab)}
            >
              <span className="mobile-nav-icon">
                {tab === 'overview' && '📊'}
                {tab === 'nutrition' && '🥗'}
                {tab === 'fitness' && '🏃'}
                {tab === 'profile' && '👤'}
              </span>
              <span className="mobile-nav-label">{tab}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }
}

export default DashboardHome;