import React from 'react';
import { account, databases, DB_ID, USER_COLLECTION } from "../appwrite/config";
import { ID } from "appwrite";
import './Signup.css';

class HealthSignup extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      currentStep: 1,
      isLoading: false,
      form: {
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        age: "",
        dob: "",
        gender: "",
        height: "",
        weight: "",
        medicalConditions: "",
        allergies: "",
        dietaryPreferences: "",
        physicalActivityLevel: "",
        healthGoals: "",
        contactInfo: ""
      },
      errors: {},
      acceptedTerms: false
    };
  }

  handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      this.setState({ [name]: checked });
    } else {
      this.setState(prevState => ({
        form: {
          ...prevState.form,
          [name]: value
        },
        errors: {
          ...prevState.errors,
          [name]: ''
        }
      }));
    }
  };

  validateStep = (step) => {
    const { form } = this.state;
    const errors = {};

    switch(step) {
      case 1:
        if (!form.name.trim()) errors.name = 'Name is required';
        if (!form.email.trim()) {
          errors.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(form.email)) {
          errors.email = 'Email is invalid';
        }
        if (!form.dob) errors.dob = 'Date of birth is required';
        if (!form.gender) errors.gender = 'Please select gender';
        break;
      
      case 2:
        if (!form.height) errors.height = 'Height is required';
        if (!form.weight) errors.weight = 'Weight is required';
        if (!form.physicalActivityLevel) errors.physicalActivityLevel = 'Activity level is required';
        break;
      
      case 4:
        if (!form.password) {
          errors.password = 'Password is required';
        } else if (form.password.length < 8) {
          errors.password = 'Password must be at least 8 characters';
        }
        
        if (!form.confirmPassword) {
          errors.confirmPassword = 'Please confirm password';
        } else if (form.password !== form.confirmPassword) {
          errors.confirmPassword = 'Passwords do not match';
        }
        
        if (!this.state.acceptedTerms) {
          errors.terms = 'You must accept the terms and conditions';
        }
        break;
    }

    this.setState({ errors });
    return Object.keys(errors).length === 0;
  };

  nextStep = () => {
    if (this.validateStep(this.state.currentStep)) {
      this.setState(prevState => ({
        currentStep: prevState.currentStep + 1
      }));
    }
  };

  prevStep = () => {
    this.setState(prevState => ({
      currentStep: prevState.currentStep - 1
    }));
  };

  calculateBMI = () => {
    const { height, weight } = this.state.form;
    if (height && weight) {
      const heightInMeters = height / 100;
      const bmi = (weight / (heightInMeters * heightInMeters)).toFixed(1);
      return parseFloat(bmi);
    }
    return null;
  };

  getBMICategory = (bmi) => {
    if (bmi < 18.5) return { label: 'Underweight', color: '#3B82F6', text: 'text-blue-600' };
    if (bmi < 25) return { label: 'Healthy', color: '#10B981', text: 'text-green-600' };
    if (bmi < 30) return { label: 'Overweight', color: '#F59E0B', text: 'text-yellow-600' };
    return { label: 'Obese', color: '#EF4444', text: 'text-red-600' };
  };

  getStepIcon = (stepNumber) => {
    const icons = {
      1: '👤',
      2: '📊',
      3: '🏥',
      4: '🔒'
    };
    return icons[stepNumber] || '📋';
  };

  signup = async () => {
    if (!this.validateStep(4)) return;

    this.setState({ isLoading: true });
    
    try {
      // Create Appwrite Auth User
      const user = await account.create(
        ID.unique(),
        this.state.form.email,
        this.state.form.password
      );

      // Calculate BMI for storage
      const bmi = this.calculateBMI();
      const bmiCategory = bmi ? this.getBMICategory(bmi).label : null;

      // Store User Health Profile
      await databases.createDocument(
        DB_ID,
        USER_COLLECTION,
        ID.unique(),
        {
          userId: user.$id,
          name: this.state.form.name,
          email: this.state.form.email,
          age: Number(this.state.form.age),
          dob: this.state.form.dob,
          gender: this.state.form.gender,
          height: Number(this.state.form.height),
          weight: Number(this.state.form.weight),
          medicalConditions: this.state.form.medicalConditions,
          allergies: this.state.form.allergies,
          dietaryPreferences: this.state.form.dietaryPreferences,
          physicalActivityLevel: this.state.form.physicalActivityLevel,
          healthGoals: this.state.form.healthGoals,
          contactInfo: this.state.form.contactInfo,
          bmi: bmi,
          bmiCategory: bmiCategory
        }
      );

      // Show success and redirect
      this.showNotification('success', 'Account created successfully! Welcome to your health journey.');
      setTimeout(() => {
        window.location.href = '/dashboard'; // Redirect to dashboard
      }, 2000);

    } catch (err) {
      this.showNotification('error', err.message || 'Signup failed. Please try again.');
    } finally {
      this.setState({ isLoading: false });
    }
  };

  showNotification = (type, message) => {
    // You can implement a proper notification system here
    alert(`${type === 'success' ? '✅' : '❌'} ${message}`);
  };

  renderStepOne = () => {
    const { form, errors } = this.state;

    return (
      <div className="signup-step">
        <div className="step-header">
          <span className="step-icon">{this.getStepIcon(1)}</span>
          <div>
            <h3>Personal Information</h3>
            <p>Tell us about yourself to get started</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="name">Full Name *</label>
            <input
              id="name"
              name="name"
              type="text"
              value={form.name}
              onChange={this.handleChange}
              className={`form-input ${errors.name ? 'error' : ''}`}
              placeholder="Enter your full name"
            />
            {errors.name && <span className="error-message">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address *</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={this.handleChange}
              className={`form-input ${errors.email ? 'error' : ''}`}
              placeholder="your@email.com"
            />
            {errors.email && <span className="error-message">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="dob">Date of Birth *</label>
            <input
              id="dob"
              name="dob"
              type="date"
              value={form.dob}
              onChange={this.handleChange}
              className={`form-input ${errors.dob ? 'error' : ''}`}
            />
            {errors.dob && <span className="error-message">{errors.dob}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="age">Age</label>
            <input
              id="age"
              name="age"
              type="number"
              value={form.age}
              onChange={this.handleChange}
              className="form-input"
              placeholder="30"
              min="1"
              max="120"
            />
          </div>

          <div className="form-group">
            <label htmlFor="gender">Gender *</label>
            <select
              id="gender"
              name="gender"
              value={form.gender}
              onChange={this.handleChange}
              className={`form-input ${errors.gender ? 'error' : ''}`}
            >
              <option value="">Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="prefer-not-to-say">Prefer not to say</option>
            </select>
            {errors.gender && <span className="error-message">{errors.gender}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="contactInfo">Contact Information</label>
            <input
              id="contactInfo"
              name="contactInfo"
              type="text"
              value={form.contactInfo}
              onChange={this.handleChange}
              className="form-input"
              placeholder="Phone number or alternative contact"
            />
          </div>
        </div>
      </div>
    );
  };

  renderStepTwo = () => {
    const { form, errors } = this.state;
    const bmi = this.calculateBMI();
    const bmiCategory = bmi ? this.getBMICategory(bmi) : null;

    return (
      <div className="signup-step">
        <div className="step-header">
          <span className="step-icon">{this.getStepIcon(2)}</span>
          <div>
            <h3>Health Metrics</h3>
            <p>Your physical measurements for personalized tracking</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group health-metric">
            <label htmlFor="height">Height (cm) *</label>
            <div className="metric-input-wrapper">
              <input
                id="height"
                name="height"
                type="number"
                value={form.height}
                onChange={this.handleChange}
                className={`form-input metric-input ${errors.height ? 'error' : ''}`}
                placeholder="175"
                min="50"
                max="250"
              />
              <span className="metric-unit">cm</span>
            </div>
            {errors.height && <span className="error-message">{errors.height}</span>}
          </div>

          <div className="form-group health-metric">
            <label htmlFor="weight">Weight (kg) *</label>
            <div className="metric-input-wrapper">
              <input
                id="weight"
                name="weight"
                type="number"
                value={form.weight}
                onChange={this.handleChange}
                className={`form-input metric-input ${errors.weight ? 'error' : ''}`}
                placeholder="70"
                min="20"
                max="300"
              />
              <span className="metric-unit">kg</span>
            </div>
            {errors.weight && <span className="error-message">{errors.weight}</span>}
          </div>

          {bmi && (
            <div className="bmi-display" style={{ borderLeftColor: bmiCategory.color }}>
              <div className="bmi-value">
                <span className="bmi-number">{bmi}</span>
                <span className={`bmi-category ${bmiCategory.text}`}>
                  {bmiCategory.label}
                </span>
              </div>
              <div className="bmi-info">
                <p>Body Mass Index</p>
                <small>Healthy range: 18.5 - 24.9</small>
              </div>
            </div>
          )}

          <div className="form-group full-width">
            <label htmlFor="physicalActivityLevel">Physical Activity Level *</label>
            <select
              id="physicalActivityLevel"
              name="physicalActivityLevel"
              value={form.physicalActivityLevel}
              onChange={this.handleChange}
              className={`form-input ${errors.physicalActivityLevel ? 'error' : ''}`}
            >
              <option value="">Select your activity level</option>
              <option value="sedentary">Sedentary (office job, little exercise)</option>
              <option value="lightly-active">Lightly Active (light exercise 1-3 days/week)</option>
              <option value="moderately-active">Moderately Active (moderate exercise 3-5 days/week)</option>
              <option value="very-active">Very Active (hard exercise 6-7 days/week)</option>
              <option value="extra-active">Extra Active (very hard exercise, physical job)</option>
            </select>
            {errors.physicalActivityLevel && (
              <span className="error-message">{errors.physicalActivityLevel}</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  renderStepThree = () => {
    const { form } = this.state;

    return (
      <div className="signup-step">
        <div className="step-header">
          <span className="step-icon">{this.getStepIcon(3)}</span>
          <div>
            <h3>Health Profile</h3>
            <p>Important health information for personalized recommendations</p>
          </div>
        </div>

        <div className="form-grid health-profile">
          <div className="form-group medical-info">
            <label htmlFor="medicalConditions">
              <span className="info-icon">💊</span>
              Medical Conditions
            </label>
            <textarea
              id="medicalConditions"
              name="medicalConditions"
              value={form.medicalConditions}
              onChange={this.handleChange}
              className="form-textarea medical"
              placeholder="e.g., Diabetes Type 2, Hypertension, Asthma"
              rows="3"
            />
          </div>

          <div className="form-group medical-info">
            <label htmlFor="allergies">
              <span className="info-icon">⚠️</span>
              Allergies
            </label>
            <textarea
              id="allergies"
              name="allergies"
              value={form.allergies}
              onChange={this.handleChange}
              className="form-textarea allergy"
              placeholder="e.g., Peanuts, Penicillin, Pollen"
              rows="3"
            />
          </div>

          <div className="form-group">
            <label htmlFor="dietaryPreferences">
              <span className="info-icon">🥗</span>
              Dietary Preferences
            </label>
            <textarea
              id="dietaryPreferences"
              name="dietaryPreferences"
              value={form.dietaryPreferences}
              onChange={this.handleChange}
              className="form-textarea dietary"
              placeholder="e.g., Vegetarian, Gluten-free, Low Sodium"
              rows="3"
            />
          </div>

          <div className="form-group">
            <label htmlFor="healthGoals">
              <span className="info-icon">🎯</span>
              Health Goals
            </label>
            <textarea
              id="healthGoals"
              name="healthGoals"
              value={form.healthGoals}
              onChange={this.handleChange}
              className="form-textarea goals"
              placeholder="e.g., Lose 10kg, Build muscle, Improve sleep, Reduce stress"
              rows="3"
            />
          </div>
        </div>
      </div>
    );
  };

  renderStepFour = () => {
    const { form, errors, acceptedTerms, isLoading } = this.state;
    const passwordStrength = this.calculatePasswordStrength(form.password);

    return (
      <div className="signup-step">
        <div className="step-header">
          <span className="step-icon">{this.getStepIcon(4)}</span>
          <div>
            <h3>Account Security</h3>
            <p>Create secure login credentials</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="password">Password *</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={this.handleChange}
              className={`form-input ${errors.password ? 'error' : ''}`}
              placeholder="Create a strong password"
            />
            {form.password && (
              <div className="password-strength">
                <div className="strength-bar">
                  <div 
                    className="strength-fill"
                    style={{ 
                      width: `${passwordStrength.score * 25}%`,
                      backgroundColor: passwordStrength.color
                    }}
                  ></div>
                </div>
                <span className="strength-text">{passwordStrength.text}</span>
              </div>
            )}
            {errors.password && <span className="error-message">{errors.password}</span>}
            <div className="password-hints">
              <p className="hint-title">Password must contain:</p>
              <ul>
                <li className={form.password.length >= 8 ? 'valid' : ''}>
                  At least 8 characters
                </li>
                <li className={/[A-Z]/.test(form.password) ? 'valid' : ''}>
                  One uppercase letter
                </li>
                <li className={/[0-9]/.test(form.password) ? 'valid' : ''}>
                  One number
                </li>
                <li className={/[^A-Za-z0-9]/.test(form.password) ? 'valid' : ''}>
                  One special character
                </li>
              </ul>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password *</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={this.handleChange}
              className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
              placeholder="Re-enter your password"
            />
            {errors.confirmPassword && (
              <span className="error-message">{errors.confirmPassword}</span>
            )}
            {form.password && form.confirmPassword && form.password === form.confirmPassword && (
              <span className="success-message">✓ Passwords match</span>
            )}
          </div>

          <div className="form-group full-width terms-group">
            <div className="terms-container">
              <input
                id="acceptedTerms"
                name="acceptedTerms"
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => this.setState({ acceptedTerms: e.target.checked })}
                className="terms-checkbox"
              />
              <label htmlFor="acceptedTerms" className="terms-label">
                I agree to the <a href="/terms" className="terms-link">Terms of Service</a> and{' '}
                <a href="/privacy" className="terms-link">Privacy Policy</a>. I understand my health 
                data will be used to provide personalized recommendations.
              </label>
            </div>
            {errors.terms && <span className="error-message">{errors.terms}</span>}
          </div>
        </div>

        <div className="form-group full-width">
          <button
            onClick={this.signup}
            disabled={isLoading}
            className="submit-button"
          >
            {isLoading ? (
              <>
                <span className="spinner"></span>
                Creating Account...
              </>
            ) : (
              'Complete Registration'
            )}
          </button>
          <p className="disclaimer">
            By creating an account, you'll get personalized health insights, tracking tools, 
            and expert recommendations.
          </p>
        </div>
      </div>
    );
  };

  calculatePasswordStrength = (password) => {
    if (!password) return { score: 0, text: 'Very Weak', color: '#EF4444' };
    
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    
    const levels = [
      { text: 'Very Weak', color: '#EF4444' },
      { text: 'Weak', color: '#F59E0B' },
      { text: 'Fair', color: '#F59E0B' },
      { text: 'Good', color: '#10B981' },
      { text: 'Strong', color: '#10B981' }
    ];
    
    return { score, ...levels[score] };
  };

  renderStepNavigation = () => {
    const { currentStep } = this.state;
    const totalSteps = 4;

    return (
      <div className="step-navigation">
        <button
          onClick={this.prevStep}
          disabled={currentStep === 1}
          className={`nav-button prev ${currentStep === 1 ? 'disabled' : ''}`}
        >
          ← Previous
        </button>
        
        <div className="step-indicator">
          {[...Array(totalSteps)].map((_, index) => (
            <div
              key={index}
              className={`step-dot ${index + 1 <= currentStep ? 'active' : ''}`}
              onClick={() => this.setState({ currentStep: index + 1 })}
            />
          ))}
          <span className="step-text">
            Step {currentStep} of {totalSteps}
          </span>
        </div>
        
        {currentStep < totalSteps ? (
          <button onClick={this.nextStep} className="nav-button next">
            Next →
          </button>
        ) : null}
      </div>
    );
  };

  render() {
    const { currentStep } = this.state;

    return (
      <div className="health-signup-container">
        <div className="signup-wrapper">
          {/* Header */}
          <header className="signup-header">
            <div className="logo-container">
              <div className="logo-icon">🏥</div>
              <h1>HealthTrack Pro</h1>
            </div>
            <p className="tagline">Your Personal Health Journey Starts Here</p>
          </header>

          {/* Main Form */}
          <main className="signup-main">
            {this.renderStepNavigation()}
            
            <div className="form-container">
              {currentStep === 1 && this.renderStepOne()}
              {currentStep === 2 && this.renderStepTwo()}
              {currentStep === 3 && this.renderStepThree()}
              {currentStep === 4 && this.renderStepFour()}
            </div>

            {this.renderStepNavigation()}
          </main>

          {/* Features Section */}
          <section className="features-section">
            <h3>Why Choose HealthTrack Pro?</h3>
            <div className="features-grid">
              <div className="feature-card">
                <div className="feature-icon">📈</div>
                <h4>Personalized Tracking</h4>
                <p>Monitor health metrics with AI-powered insights</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon">🍎</div>
                <h4>Smart Recommendations</h4>
                <p>Customized diet and exercise plans</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon">🔒</div>
                <h4>Secure & Private</h4>
                <p>Your health data is encrypted and protected</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon">👨‍⚕️</div>
                <h4>Expert Insights</h4>
                <p>Based on medical guidelines and research</p>
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer className="signup-footer">
            <p>
              Already have an account? <a href="/login" className="login-link">Sign In</a>
            </p>
            <p className="copyright">© 2024 HealthTrack Pro. All rights reserved.</p>
          </footer>
        </div>
      </div>
    );
  }
}

export default HealthSignup;