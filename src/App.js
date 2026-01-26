import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { account } from './appwrite/config';
import './App.css';

import HealthSignup from './pages/Signup';
import Login from './pages/Login';
import DashboardHome from './pages/DashboardHome';
import Profile from './pages/Profile';
import Appointments from './pages/Appointments';
import FoodLog from './pages/FoodLog';
import ExerciseLog from './pages/ExerciseLog';
import Reports from './pages/Reports';
import Chatbot from './components/Chatbot';
import FoodUpload from './components/FoodUpload';
import ExerciseTracker from './components/ExerciseTracker';
import Reminder from './components/Reminder';
import ReportCard from './components/ReportCard';
import NotFound from './pages/NotFound';

// Auth context for user management
export const AuthContext = React.createContext();

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const userData = await account.get();
      setUser(userData);
    } catch (error) {
      console.error('User not authenticated:', error);
      navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" />;
};

// Public Route Component (redirects if logged in)
const PublicRoute = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const userData = await account.get();
      setUser(userData);
    } catch (error) {
      // User is not authenticated, which is fine for public routes
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return user ? <Navigate to="/dashboard" /> : children;
};

// Layout Component for authenticated pages
const AppLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetchUser();
  }, []);

  const fetchUser = async () => {
    try {
      const userData = await account.get();
      setUser(userData);
    } catch (error) {
      console.error('Error fetching user:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await account.deleteSession('current');
      window.location.href = '/login';
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  return (
    <div className="app-layout">
      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <button 
            className="menu-toggle" 
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            ☰
          </button>
          <div className="logo">
            {/* <span className="logo-icon">🏥</span> */}
            <h1 className='heading-123456'>HealthTrack Pro</h1>
          </div>
        </div>
        
        <div className="header-right">
          <div className="header-actions">
            <div className="user-dropdown">
              <div className="user-avatar">
                {user?.name?.charAt(0) || 'U'}
              </div>
              <span className="user-name">{user?.name || 'User'}</span>
              <div className="dropdown-menu">
                <a href="/profile">Profile</a>
                <a href="/settings">Settings</a>
                <button className='logout-button' onClick={handleLogout}>Logout</button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h3>Navigation</h3>
          <button 
            className="close-sidebar" 
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>
        
        <nav className="sidebar-nav">
          <a href="/dashboard" className="nav-item active">
            <span className="nav-icon">📊</span>
            <span className="nav-text">Dashboard</span>
          </a>
          
          <div className="nav-section">
            <h4 className="section-title">Health Tracking</h4>
            <a href="/nutrition" className="nav-item">
              <span className="nav-icon">🥗</span>
              <span className="nav-text">Nutrition</span>
            </a>
            <a href="/fitness" className="nav-item">
              <span className="nav-icon">🏃</span>
              <span className="nav-text">Fitness</span>
            </a>
            <a href="/food-log" className="nav-item">
              <span className="nav-icon">📝</span>
              <span className="nav-text">Food Log</span>
            </a>
            <a href="/exercise-log" className="nav-item">
              <span className="nav-icon">💪</span>
              <span className="nav-text">Exercise Log</span>
            </a>
          </div>
          
          <div className="nav-section">
            <h4 className="section-title">Health Management</h4>
            <a href="/appointments" className="nav-item">
              <span className="nav-icon">🏥</span>
              <span className="nav-text">Appointments</span>
            </a>
            <a href="/medications" className="nav-item">
              <span className="nav-icon">💊</span>
              <span className="nav-text">Medications</span>
            </a>
            <a href="/reminders" className="nav-item">
              <span className="nav-icon">⏰</span>
              <span className="nav-text">Reminders</span>
            </a>
          </div>
          
          <div className="nav-section">
            <h4 className="section-title">Analytics</h4>
            <a href="/reports" className="nav-item">
              <span className="nav-icon">📈</span>
              <span className="nav-text">Reports</span>
            </a>
            <a href="/goals" className="nav-item">
              <span className="nav-icon">🎯</span>
              <span className="nav-text">Goals</span>
            </a>
            <a href="/progress" className="nav-item">
              <span className="nav-icon">📊</span>
              <span className="nav-text">Progress</span>
            </a>
          </div>
          
          <div className="nav-section">
            <h4 className="section-title">Tools</h4>
            <a href="/chatbot" className="nav-item">
              <span className="nav-icon">🤖</span>
              <span className="nav-text">Health Assistant</span>
            </a>
            <a href="/food-upload" className="nav-item">
              <span className="nav-icon">📸</span>
              <span className="nav-text">Food Upload</span>
            </a>
            <a href="/bmi-calculator" className="nav-item">
              <span className="nav-icon">⚖️</span>
              <span className="nav-text">BMI Calculator</span>
            </a>
          </div>
          
          <div className="nav-section">
            <h4 className="section-title">Account</h4>
            <a href="/profile" className="nav-item">
              <span className="nav-icon">👤</span>
              <span className="nav-text">Profile</span>
            </a>
            <a href="/settings" className="nav-item">
              <span className="nav-icon">⚙️</span>
              <span className="nav-text">Settings</span>
            </a>
            <button onClick={handleLogout} className="nav-item logout-btn">
              <span className="nav-icon">🚪</span>
              <span className="nav-text">Logout</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="app-main">
        <div className="main-content">
          {children}
        </div>
        
        {/* Chatbot (floating) */}
        <Chatbot />
        
        {/* Footer */}
        {/* <footer className="app-footer">
          <div className="footer-content">
            <div className="footer-section">
              <h4>HealthTrack Pro</h4>
              <p>Your personal health companion</p>
            </div>
            <div className="footer-section">
              <h4>Quick Links</h4>
              <a href="/about">About</a>
              <a href="/contact">Contact</a>
              <a href="/privacy">Privacy Policy</a>
              <a href="/terms">Terms of Service</a>
            </div>
            <div className="footer-section">
              <h4>Connect</h4>
              <div className="social-links">
                <a href="#" className="social-link">📘</a>
                <a href="#" className="social-link">🐦</a>
                <a href="#" className="social-link">📸</a>
                <a href="#" className="social-link">💼</a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <p>© 2024 HealthTrack Pro. All rights reserved.</p>
            <p className="version">v1.0.0</p>
          </div>
        </footer> */}
      </main>
      
      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div 
          className="sidebar-overlay" 
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}
    </div>
  );
};

// Main App Component
function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const userData = await account.get();
      setUser(userData);
    } catch (error) {
      console.log('User not authenticated');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="initial-loading">
        <div className="loading-content">
          <div className="health-logo">
            <span className="logo-pulse">❤️</span>
          </div>
          <h1>HealthTrack Pro</h1>
          <p>Loading your health journey...</p>
          <div className="loading-progress">
            <div className="progress-bar"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
          
          <Route path="/login" element={
            <PublicRoute>
                <Login />
            </PublicRoute>
          } />
          
          <Route path="/signup" element={
            <PublicRoute>
                <HealthSignup />
            </PublicRoute>
          } />
          
          {/* Protected Routes with Layout */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <AppLayout>
                <DashboardHome />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/profile" element={
            <ProtectedRoute>
              <AppLayout>
                <Profile />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/appointments" element={
            <ProtectedRoute>
              <AppLayout>
                <Appointments />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/food-log" element={
            <ProtectedRoute>
              <AppLayout>
                <FoodLog />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/exercise-log" element={
            <ProtectedRoute>
              <AppLayout>
                <ExerciseLog />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/reports" element={
            <ProtectedRoute>
              <AppLayout>
                <Reports />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          {/* Component Routes */}
          <Route path="/chatbot" element={
            <ProtectedRoute>
              <AppLayout>
                <Chatbot />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/food-upload" element={
            <ProtectedRoute>
              <AppLayout>
                <FoodUpload />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/exercise-tracker" element={
            <ProtectedRoute>
              <AppLayout>
                <ExerciseTracker />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/reminders" element={
            <ProtectedRoute>
              <AppLayout>
                <Reminder />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/report-card" element={
            <ProtectedRoute>
              <AppLayout>
                <ReportCard />
              </AppLayout>
            </ProtectedRoute>
          } />
          
          {/* 404 Page */}
          <Route path="*" element={
            <div className="not-found-page">
              <NotFound />
            </div>
          } />
        </Routes>
      </Router>
    </AuthContext.Provider>
  );
}

export default App;
