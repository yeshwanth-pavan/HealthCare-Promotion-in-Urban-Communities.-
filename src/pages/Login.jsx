import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../appwrite/config';
import './Login.css';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  
  const navigate = useNavigate();

  // Check if user is already logged in
  useEffect(() => {
    const checkAuth = async () => {
      const isLoggedIn = await authService.isLoggedIn();
      if (isLoggedIn) {
        navigate('/dashboard');
      }
    };
    checkAuth();
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear errors when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    
    // Clear login error
    if (loginError) {
      setLoginError('');
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    setLoginError('');
    
    try {
      const { user } = await authService.loginUser(formData.email, formData.password);
      
      // Store remember me preference
      if (formData.rememberMe) {
        localStorage.setItem('rememberMe', 'true');
        localStorage.setItem('userEmail', formData.email);
      } else {
        localStorage.removeItem('rememberMe');
        localStorage.removeItem('userEmail');
      }
      
      // Check if user has a profile, if not redirect to complete profile
      // You can add this check if needed
      
      // Redirect to dashboard
      navigate('/dashboard');
      
    } catch (error) {
      console.error('Login error:', error);
      
      // Handle different error types
      if (error.code === 401) {
        setLoginError('Invalid email or password');
      } else if (error.code === 400) {
        setLoginError('Please check your email and password');
      } else if (error.code === 429) {
        setLoginError('Too many attempts. Please try again later.');
      } else if (error.message.includes('network')) {
        setLoginError('Network error. Please check your connection.');
      } else {
        setLoginError('Login failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    
    if (!resetEmail.trim()) {
      setErrors({ email: 'Email is required for password reset' });
      return;
    }
    
    if (!/\S+@\S+\.\S+/.test(resetEmail)) {
      setErrors({ email: 'Please enter a valid email' });
      return;
    }
    
    setIsLoading(true);
    
    try {
      // Replace with your actual reset URL
      const resetUrl = `${window.location.origin}/reset-password`;
      await authService.requestPasswordReset(resetEmail, resetUrl);
      
      setResetSent(true);
      setLoginError('');
    } catch (error) {
      console.error('Password reset error:', error);
      setLoginError('Failed to send reset email. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialLogin = (provider) => {
    // For now, show message. In production, implement OAuth with Appwrite
    setLoginError(`${provider} login is currently unavailable. Please use email/password.`);
  };

  const handleDemoLogin = async () => {
    // Demo credentials (remove in production)
    setFormData({
      email: 'demo@healthtrack.com',
      password: 'demo123',
      rememberMe: false
    });
    
    // Auto-login after setting demo credentials
    setTimeout(() => {
      document.querySelector('form').dispatchEvent(new Event('submit'));
    }, 500);
  };

  return (
    <div className="login-container">
      <div className="login-wrapper">
        {/* Left Side - Welcome & Info */}
        <div className="login-left">
          <div className="welcome-content">
            <div className="logo">
              <span className="logo-icon">🏥</span>
              <h1>HealthTrack Pro</h1>
            </div>
            
            <div className="welcome-text">
              <h2>Welcome Back!</h2>
              <p>Continue your health journey with personalized tracking, insights, and recommendations.</p>
            </div>
            
            <div className="features-list">
              <div className="feature-item">
                <span className="feature-icon">📊</span>
                <div>
                  <h4>Track Progress</h4>
                  <p>Monitor your health metrics in real-time</p>
                </div>
              </div>
              
              <div className="feature-item">
                <span className="feature-icon">🥗</span>
                <div>
                  <h4>Smart Nutrition</h4>
                  <p>Get personalized diet recommendations</p>
                </div>
              </div>
              
              <div className="feature-item">
                <span className="feature-icon">🏃</span>
                <div>
                  <h4>Fitness Plans</h4>
                  <p>Custom workout routines for your goals</p>
                </div>
              </div>
              
              <div className="feature-item">
                <span className="feature-icon">💊</span>
                <div>
                  <h4>Health Reminders</h4>
                  <p>Never miss medications or appointments</p>
                </div>
              </div>
            </div>
            
            <div className="stats">
              <div className="stat-item">
                <span className="stat-number">10K+</span>
                <span className="stat-label">Active Users</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">95%</span>
                <span className="stat-label">Health Improvement</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">24/7</span>
                <span className="stat-label">Support</span>
              </div>
            </div>
          </div>
        </div>
        
        {/* Right Side - Login Form */}
        <div className="login-right">
          <div className="login-form-container">
            <div className="form-header">
              <h2>{isForgotPassword ? 'Reset Password' : 'Sign In'}</h2>
              <p>
                {isForgotPassword 
                  ? 'Enter your email to receive reset instructions'
                  : 'Access your health dashboard'
                }
              </p>
            </div>
            
            {/* Error Message */}
            {loginError && (
              <div className="error-alert">
                <span className="error-icon">⚠️</span>
                <span>{loginError}</span>
              </div>
            )}
            
            {/* Success Message */}
            {resetSent && (
              <div className="success-alert">
                <span className="success-icon">✅</span>
                <div>
                  <h4>Reset Email Sent!</h4>
                  <p>Check your email for password reset instructions.</p>
                </div>
              </div>
            )}
            
            {/* Forgot Password Form */}
            {isForgotPassword && !resetSent ? (
              <form onSubmit={handleForgotPassword} className="login-form">
                <div className="form-group">
                  <label htmlFor="resetEmail">Email Address</label>
                  <input
                    type="email"
                    id="resetEmail"
                    name="resetEmail"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className={`form-input ${errors.email ? 'error' : ''}`}
                    placeholder="Enter your registered email"
                    disabled={isLoading}
                  />
                  {errors.email && <span className="error-message">{errors.email}</span>}
                </div>
                
                <div className="form-actions">
                  <button
                    type="submit"
                    className="login-button"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <span className="spinner"></span>
                        Sending...
                      </>
                    ) : (
                      'Send Reset Link'
                    )}
                  </button>
                  
                  <button
                    type="button"
                    className="back-to-login"
                    onClick={() => {
                      setIsForgotPassword(false);
                      setResetEmail('');
                      setErrors({});
                      setLoginError('');
                    }}
                    disabled={isLoading}
                  >
                    ← Back to Login
                  </button>
                </div>
              </form>
            ) : (
              /* Login Form */
              <form onSubmit={handleLogin} className="login-form">
                <div className="form-group">
                  <label htmlFor="email">Email Address</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className={`form-input ${errors.email ? 'error' : ''}`}
                    placeholder="Enter your email"
                    disabled={isLoading}
                    autoComplete="email"
                  />
                  {errors.email && <span className="error-message">{errors.email}</span>}
                </div>
                
                <div className="form-group">
                  <label htmlFor="password">Password</label>
                  <div className="password-input-wrapper">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      className={`form-input ${errors.password ? 'error' : ''}`}
                      placeholder="Enter your password"
                      disabled={isLoading}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex="-1"
                    >
                      {showPassword ? '👁️' : '👁️‍🗨️'}
                    </button>
                  </div>
                  {errors.password && <span className="error-message">{errors.password}</span>}
                </div>
                
                <div className="form-options">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="rememberMe"
                      checked={formData.rememberMe}
                      onChange={handleChange}
                      disabled={isLoading}
                    />
                    <span className="checkmark"></span>
                    Remember me
                  </label>
                  
                  <button
                    type="button"
                    className="forgot-password"
                    onClick={() => setIsForgotPassword(true)}
                    disabled={isLoading}
                  >
                    Forgot password?
                  </button>
                </div>
                
                <button
                  type="submit"
                  className="login-button"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <span className="spinner"></span>
                      Signing In...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </button>
                
                {/* Demo Login Button (remove in production) */}
                <button
                  type="button"
                  className="demo-button"
                  onClick={handleDemoLogin}
                  disabled={isLoading}
                >
                  Try Demo Account
                </button>
                
                <div className="divider">
                  <span>Or continue with</span>
                </div>
                
                <div className="social-login">
                  <button
                    type="button"
                    className="social-button google"
                    onClick={() => handleSocialLogin('Google')}
                    disabled={isLoading}
                  >
                    <span className="social-icon">G</span>
                    Google
                  </button>
                  
                  <button
                    type="button"
                    className="social-button github"
                    onClick={() => handleSocialLogin('GitHub')}
                    disabled={isLoading}
                  >
                    <span className="social-icon">G</span>
                    GitHub
                  </button>
                </div>
              </form>
            )}
            
            <div className="form-footer">
              <p>
                Don't have an account?{' '}
                <Link to="/signup" className="signup-link">
                  Sign up now
                </Link>
              </p>
              
              <div className="security-note">
                <span className="security-icon">🔒</span>
                <span>Your data is securely encrypted</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;