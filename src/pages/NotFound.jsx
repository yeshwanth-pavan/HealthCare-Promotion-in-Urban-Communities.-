// src/pages/NotFound.js
import React from 'react';
import { Link } from 'react-router-dom';
import './NotFound.css'; // Optional CSS file

const NotFound = () => {
  return (
    <div className="not-found-container">
      <div className="not-found-content">
        {/* Animated Health Icon */}
        <div className="health-icon">
          <div className="heart-beat">❤️</div>
          <div className="pulse-ring"></div>
          <div className="pulse-ring delay-1"></div>
          <div className="pulse-ring delay-2"></div>
        </div>
        
        <h1 className="not-found-title">404</h1>
        <h2 className="not-found-subtitle">Healthy Path Not Found</h2>
        
        <p className="not-found-message">
          Oops! The page you're looking for seems to have taken a health break.
          Don't worry, let's get you back on track to wellness!
        </p>
        
        {/* Health-themed suggestions */}
        <div className="health-suggestions">
          <h3>While you're here, why not:</h3>
          <ul className="suggestions-list">
            <li>📝 Log today's meals</li>
            <li>🏃 Track your exercise</li>
            <li>📊 Check your health reports</li>
            <li>🤖 Chat with our health assistant</li>
          </ul>
        </div>
        
        {/* Navigation buttons */}
        <div className="not-found-actions">
          <Link to="/dashboard" className="btn btn-primary">
            🏠 Go to Dashboard
          </Link>
          
          <Link to="/food-log" className="btn btn-secondary">
            🍎 Log Food
          </Link>
          
          <Link to="/chatbot" className="btn btn-tertiary">
            🤖 Ask for Help
          </Link>
        </div>
        
        {/* Health Tips */}
        <div className="health-tips">
          <h4>💡 Health Tip of the Moment:</h4>
          <p className="tip-text">
            "Drinking a glass of water when you first wake up boosts metabolism 
            and helps your body prepare for the day!"
          </p>
        </div>
        
        {/* Emergency contact (optional) */}
        <div className="emergency-info">
          <p className="emergency-note">
            <strong>⚠️ Emergency:</strong> If you're experiencing a medical emergency, 
            please call your local emergency number immediately.
          </p>
        </div>
        
        {/* Back to safety */}
        <div className="safety-message">
          <p>Stay healthy and hydrated! 💧</p>
        </div>
      </div>
      
      {/* Decorative health elements */}
      <div className="health-elements">
        <div className="element fruit">🍎</div>
        <div className="element exercise">🏃</div>
        <div className="element water">💧</div>
        <div className="element sleep">😴</div>
        <div className="element heart">❤️</div>
      </div>
    </div>
  );
};

export default NotFound;