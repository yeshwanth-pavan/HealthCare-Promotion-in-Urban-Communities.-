import React, { useState, useEffect } from 'react';
import { authService, userProfileService, storageService, avatarService } from '../appwrite/config';
import './Profile.css';
import defaultProfile from "../utils/default-profile-account-unknown-icon-black-silhouette-free-vector.jpg";


const Profile = () => {
  const [activeTab, setActiveTab] = useState('personal');
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    // Personal Information
    name: '',
    email: '',
    age: '',
    dob: '',
    gender: '',
    contactInfo: '',
    
    // Health Information
    height: '',
    weight: '',
    bloodType: '',
    medicalConditions: '',
    allergies: '',
    medications: '',
    
    // Lifestyle
    dietaryPreferences: '',
    physicalActivityLevel: '',
    sleepPattern: '',
    stressLevel: '',
    smokingStatus: '',
    alcoholConsumption: '',
    
    // Goals
    healthGoals: '',
    targetWeight: '',
    targetBMI: '',
    dailyStepsGoal: '',
    dailyWaterGoal: '',
    
    // Emergency Contacts
    emergencyContact1: '',
    emergencyContact1Phone: '',
    emergencyContact1Relation: '',
    emergencyContact2: '',
    emergencyContact2Phone: '',
    emergencyContact2Relation: '',
  });
  
  const [errors, setErrors] = useState({});
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);
  const [healthStats, setHealthStats] = useState({
    bmi: 0,
    bmiCategory: '',
    waterIntake: 0,
    stepsToday: 0,
    caloriesBurned: 0,
    sleepHours: 0
  });

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    setIsLoading(true);
    try {
      // Get current user
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      
      // Get user profile
      const userProfile = await userProfileService.getUserProfile(currentUser.$id);
      
      if (userProfile) {
        setProfile(userProfile);
        setFormData(prev => ({
          ...prev,
          name: userProfile.name || currentUser.name || '',
          email: currentUser.email || '',
          age: userProfile.age || '',
          dob: userProfile.dob || '',
          gender: userProfile.gender || '',
          contactInfo: userProfile.contactInfo || '',
          height: userProfile.height || '',
          weight: userProfile.weight || '',
          bloodType: userProfile.bloodType || '',
          medicalConditions: userProfile.medicalConditions || '',
          allergies: userProfile.allergies || '',
          medications: userProfile.medications || '',
          dietaryPreferences: userProfile.dietaryPreferences || '',
          physicalActivityLevel: userProfile.physicalActivityLevel || '',
          sleepPattern: userProfile.sleepPattern || '',
          stressLevel: userProfile.stressLevel || '',
          smokingStatus: userProfile.smokingStatus || '',
          alcoholConsumption: userProfile.alcoholConsumption || '',
          healthGoals: userProfile.healthGoals || '',
          targetWeight: userProfile.targetWeight || '',
          targetBMI: userProfile.targetBMI || '',
          dailyStepsGoal: userProfile.dailyStepsGoal || '10000',
          dailyWaterGoal: userProfile.dailyWaterGoal || '3',
        }));
        
        // Calculate BMI
        if (userProfile.height && userProfile.weight) {
          calculateBMI(userProfile.height, userProfile.weight);
        }
      }
      
      // Load health stats (mock data - replace with actual API calls)
      loadHealthStats();
      
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateBMI = (height, weight) => {
    if (height && weight) {
      const heightInMeters = height / 100;
      const bmi = (weight / (heightInMeters * heightInMeters)).toFixed(1);
      const category = getBMICategory(bmi);
      
      setHealthStats(prev => ({
        ...prev,
        bmi: parseFloat(bmi),
        bmiCategory: category
      }));
    }
  };

  const getBMICategory = (bmi) => {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Healthy';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
  };

  const loadHealthStats = () => {
    // Mock data - replace with actual API calls
    setHealthStats({
      bmi: healthStats.bmi || 0,
      bmiCategory: healthStats.bmiCategory || '',
      waterIntake: 2.1,
      stepsToday: 8450,
      caloriesBurned: 2350,
      sleepHours: 7.5
    });
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear errors when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    
    // Recalculate BMI if height or weight changes
    if (name === 'height' || name === 'weight') {
      if (formData.height && formData.weight) {
        calculateBMI(
          name === 'height' ? value : formData.height,
          name === 'weight' ? value : formData.weight
        );
      }
    }
  };

  const handleProfilePictureChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file
      const validTypes = ['image/jpeg', 'image/png', 'image/gif'];
      const maxSize = 5 * 1024 * 1024; // 5MB
      
      if (!validTypes.includes(file.type)) {
        alert('Please select a valid image file (JPEG, PNG, GIF)');
        return;
      }
      
      if (file.size > maxSize) {
        alert('File size should be less than 5MB');
        return;
      }
      
      setProfilePicture(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicturePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadProfilePicture = async () => {
    if (!profilePicture || !user) return;
    
    setIsUploadingPicture(true);
    try {
      const file = await storageService.uploadProfilePicture(profilePicture, user.$id);
      
      // Update profile with picture URL
      if (profile) {
        await userProfileService.updateUserProfile(profile.$id, {
          profilePictureId: file.$id
        });
      }
      
      alert('Profile picture updated successfully!');
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      alert('Failed to upload profile picture');
    } finally {
      setIsUploadingPicture(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (formData.height && formData.height < 50) {
      newErrors.height = 'Height must be at least 50cm';
    }
    
    if (formData.weight && formData.weight < 20) {
      newErrors.weight = 'Weight must be at least 20kg';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsSaving(true);
    
    try {
      if (profile) {
        // Update existing profile
        await userProfileService.updateUserProfile(profile.$id, formData);
        alert('Profile updated successfully!');
      } else {
        // Create new profile
        await userProfileService.createUserProfile(user.$id, formData);
        alert('Profile created successfully!');
      }
      
      setIsEditing(false);
      await loadUserData(); // Reload data to get updated profile
      
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Failed to save profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      try {
        await authService.deleteUserAccount();
        alert('Account deleted successfully');
        window.location.href = '/login';
      } catch (error) {
        console.error('Error deleting account:', error);
        alert('Failed to delete account. Please try again.');
      }
    }
  };

  const handleExportData = async () => {
    try {
      // Here you would typically export all user data
      const exportData = {
        user: {
          id: user.$id,
          name: user.name,
          email: user.email,
        },
        profile: profile,
        healthStats: healthStats,
        timestamp: new Date().toISOString()
      };
      
      // Convert to JSON and download
      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `healthtrack-profile-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      alert('Data exported successfully!');
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Failed to export data. Please try again.');
    }
  };

  const getProfilePictureUrl = () => {
    if (profilePicturePreview) {
      return profilePicturePreview;
    }
    
    if (profile && profile.profilePictureId) {
      return storageService.getProfilePictureUrl(profile.profilePictureId);
    }
    
    // Generate initials avatar
    return defaultProfile;
  };

  const renderPersonalInfo = () => (
    <div className="profile-section">
      <div className="section-header">
        <h3>Personal Information</h3>
        <p>Your basic personal details</p>
      </div>
      
      <div className="form-grid">
        <div className="form-group">
          <label htmlFor="name">Full Name *</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            className={`form-input ${errors.name ? 'error' : ''}`}
            placeholder="John Doe"
            disabled={!isEditing}
          />
          {errors.name && <span className="error-message">{errors.name}</span>}
        </div>
        
        <div className="form-group">
          <label htmlFor="email">Email Address *</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            className={`form-input ${errors.email ? 'error' : ''}`}
            placeholder="john@example.com"
            disabled={!isEditing}
          />
          {errors.email && <span className="error-message">{errors.email}</span>}
        </div>
        
        <div className="form-group">
          <label htmlFor="dob">Date of Birth</label>
          <input
            type="date"
            id="dob"
            name="dob"
            value={formData.dob}
            onChange={handleInputChange}
            className="form-input"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="age">Age</label>
          <input
            type="number"
            id="age"
            name="age"
            value={formData.age}
            onChange={handleInputChange}
            className="form-input"
            placeholder="30"
            min="1"
            max="120"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="gender">Gender</label>
          <select
            id="gender"
            name="gender"
            value={formData.gender}
            onChange={handleInputChange}
            className="form-input"
            disabled={!isEditing}
          >
            <option value="">Select Gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
            <option value="prefer-not-to-say">Prefer not to say</option>
          </select>
        </div>
        
        <div className="form-group">
          <label htmlFor="contactInfo">Contact Information</label>
          <input
            type="text"
            id="contactInfo"
            name="contactInfo"
            value={formData.contactInfo}
            onChange={handleInputChange}
            className="form-input"
            placeholder="Phone number"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group full-width">
          <label>Profile Picture</label>
          <div className="profile-picture-section">
            <div className="picture-preview">
              <img 
                src={getProfilePictureUrl()} 
                alt="Profile" 
                className="profile-image"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = avatarService.getUserAvatar(formData.name || 'User');
                }}
              />
            </div>
            
            {isEditing && (
              <div className="picture-actions">
                <label htmlFor="profilePicture" className="upload-btn">
                  {isUploadingPicture ? (
                    <>
                      <span className="spinner small"></span>
                      Uploading...
                    </>
                  ) : (
                    'Change Picture'
                  )}
                </label>
                <input
                  type="file"
                  id="profilePicture"
                  accept="image/*"
                  onChange={handleProfilePictureChange}
                  className="hidden"
                  disabled={isUploadingPicture}
                />
                
                {profilePicture && (
                  <button
                    type="button"
                    className="save-picture-btn"
                    onClick={uploadProfilePicture}
                    disabled={isUploadingPicture}
                  >
                    Save Picture
                  </button>
                )}
                
                <p className="picture-note">
                  JPG, PNG or GIF. Max 5MB.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderHealthInfo = () => (
    <div className="profile-section">
      <div className="section-header">
        <h3>Health Information</h3>
        <p>Your medical and health details</p>
      </div>
      
      <div className="form-grid">
        <div className="form-group">
          <label htmlFor="height">Height (cm)</label>
          <input
            type="number"
            id="height"
            name="height"
            value={formData.height}
            onChange={handleInputChange}
            className={`form-input ${errors.height ? 'error' : ''}`}
            placeholder="175"
            min="50"
            max="250"
            disabled={!isEditing}
          />
          {errors.height && <span className="error-message">{errors.height}</span>}
        </div>
        
        <div className="form-group">
          <label htmlFor="weight">Weight (kg)</label>
          <input
            type="number"
            id="weight"
            name="weight"
            value={formData.weight}
            onChange={handleInputChange}
            className={`form-input ${errors.weight ? 'error' : ''}`}
            placeholder="70"
            min="20"
            max="300"
            disabled={!isEditing}
          />
          {errors.weight && <span className="error-message">{errors.weight}</span>}
        </div>
        
        <div className="form-group">
          <label htmlFor="bloodType">Blood Type</label>
          <select
            id="bloodType"
            name="bloodType"
            value={formData.bloodType}
            onChange={handleInputChange}
            className="form-input"
            disabled={!isEditing}
          >
            <option value="">Select Blood Type</option>
            <option value="A+">A+</option>
            <option value="A-">A-</option>
            <option value="B+">B+</option>
            <option value="B-">B-</option>
            <option value="O+">O+</option>
            <option value="O-">O-</option>
            <option value="AB+">AB+</option>
            <option value="AB-">AB-</option>
          </select>
        </div>
        
        <div className="form-group full-width">
          <label htmlFor="medicalConditions">Medical Conditions</label>
          <textarea
            id="medicalConditions"
            name="medicalConditions"
            value={formData.medicalConditions}
            onChange={handleInputChange}
            className="form-textarea"
            placeholder="e.g., Diabetes Type 2, Hypertension, Asthma"
            rows="3"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group full-width">
          <label htmlFor="allergies">Allergies</label>
          <textarea
            id="allergies"
            name="allergies"
            value={formData.allergies}
            onChange={handleInputChange}
            className="form-textarea"
            placeholder="e.g., Peanuts, Penicillin, Pollen"
            rows="3"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group full-width">
          <label htmlFor="medications">Current Medications</label>
          <textarea
            id="medications"
            name="medications"
            value={formData.medications}
            onChange={handleInputChange}
            className="form-textarea"
            placeholder="e.g., Metformin 500mg daily, Lisinopril 10mg"
            rows="3"
            disabled={!isEditing}
          />
        </div>
      </div>
    </div>
  );

  const renderLifestyleInfo = () => (
    <div className="profile-section">
      <div className="section-header">
        <h3>Lifestyle Information</h3>
        <p>Your daily habits and preferences</p>
      </div>
      
      <div className="form-grid">
        <div className="form-group full-width">
          <label htmlFor="dietaryPreferences">Dietary Preferences</label>
          <textarea
            id="dietaryPreferences"
            name="dietaryPreferences"
            value={formData.dietaryPreferences}
            onChange={handleInputChange}
            className="form-textarea"
            placeholder="e.g., Vegetarian, Gluten-free, Low Sodium"
            rows="2"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="physicalActivityLevel">Physical Activity Level</label>
          <select
            id="physicalActivityLevel"
            name="physicalActivityLevel"
            value={formData.physicalActivityLevel}
            onChange={handleInputChange}
            className="form-input"
            disabled={!isEditing}
          >
            <option value="">Select Activity Level</option>
            <option value="sedentary">Sedentary (little or no exercise)</option>
            <option value="lightly-active">Lightly Active (1-3 days/week)</option>
            <option value="moderately-active">Moderately Active (3-5 days/week)</option>
            <option value="very-active">Very Active (6-7 days/week)</option>
            <option value="extra-active">Extra Active (athlete, physical job)</option>
          </select>
        </div>
        
        <div className="form-group">
          <label htmlFor="sleepPattern">Sleep Pattern (hours)</label>
          <input
            type="number"
            id="sleepPattern"
            name="sleepPattern"
            value={formData.sleepPattern}
            onChange={handleInputChange}
            className="form-input"
            placeholder="7.5"
            step="0.5"
            min="0"
            max="24"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="stressLevel">Stress Level</label>
          <select
            id="stressLevel"
            name="stressLevel"
            value={formData.stressLevel}
            onChange={handleInputChange}
            className="form-input"
            disabled={!isEditing}
          >
            <option value="">Select Stress Level</option>
            <option value="low">Low</option>
            <option value="moderate">Moderate</option>
            <option value="high">High</option>
            <option value="very-high">Very High</option>
          </select>
        </div>
        
        <div className="form-group">
          <label htmlFor="smokingStatus">Smoking Status</label>
          <select
            id="smokingStatus"
            name="smokingStatus"
            value={formData.smokingStatus}
            onChange={handleInputChange}
            className="form-input"
            disabled={!isEditing}
          >
            <option value="">Select Status</option>
            <option value="never">Never Smoked</option>
            <option value="former">Former Smoker</option>
            <option value="occasional">Occasional Smoker</option>
            <option value="regular">Regular Smoker</option>
          </select>
        </div>
        
        <div className="form-group">
          <label htmlFor="alcoholConsumption">Alcohol Consumption</label>
          <select
            id="alcoholConsumption"
            name="alcoholConsumption"
            value={formData.alcoholConsumption}
            onChange={handleInputChange}
            className="form-input"
            disabled={!isEditing}
          >
            <option value="">Select Frequency</option>
            <option value="never">Never</option>
            <option value="rarely">Rarely (special occasions)</option>
            <option value="moderate">Moderate (1-2 drinks/week)</option>
            <option value="frequent">Frequent (3+ drinks/week)</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderGoalsInfo = () => (
    <div className="profile-section">
      <div className="section-header">
        <h3>Health Goals</h3>
        <p>Set and track your health objectives</p>
      </div>
      
      <div className="form-grid">
        <div className="form-group full-width">
          <label htmlFor="healthGoals">Health Goals</label>
          <textarea
            id="healthGoals"
            name="healthGoals"
            value={formData.healthGoals}
            onChange={handleInputChange}
            className="form-textarea"
            placeholder="e.g., Lose 10kg, Build muscle, Improve sleep, Reduce stress"
            rows="3"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="targetWeight">Target Weight (kg)</label>
          <input
            type="number"
            id="targetWeight"
            name="targetWeight"
            value={formData.targetWeight}
            onChange={handleInputChange}
            className="form-input"
            placeholder="65"
            min="20"
            max="300"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="targetBMI">Target BMI</label>
          <input
            type="number"
            id="targetBMI"
            name="targetBMI"
            value={formData.targetBMI}
            onChange={handleInputChange}
            className="form-input"
            placeholder="22.5"
            step="0.1"
            min="15"
            max="40"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="dailyStepsGoal">Daily Steps Goal</label>
          <input
            type="number"
            id="dailyStepsGoal"
            name="dailyStepsGoal"
            value={formData.dailyStepsGoal}
            onChange={handleInputChange}
            className="form-input"
            placeholder="10000"
            min="1000"
            max="50000"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="dailyWaterGoal">Daily Water Goal (L)</label>
          <input
            type="number"
            id="dailyWaterGoal"
            name="dailyWaterGoal"
            value={formData.dailyWaterGoal}
            onChange={handleInputChange}
            className="form-input"
            placeholder="3"
            step="0.5"
            min="0.5"
            max="10"
            disabled={!isEditing}
          />
        </div>
      </div>
    </div>
  );

  const renderEmergencyContacts = () => (
    <div className="profile-section">
      <div className="section-header">
        <h3>Emergency Contacts</h3>
        <p>Important contacts for emergencies</p>
      </div>
      
      <div className="form-grid">
        <div className="form-group">
          <label htmlFor="emergencyContact1">Contact 1 Name</label>
          <input
            type="text"
            id="emergencyContact1"
            name="emergencyContact1"
            value={formData.emergencyContact1}
            onChange={handleInputChange}
            className="form-input"
            placeholder="Emergency Contact"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="emergencyContact1Phone">Phone Number</label>
          <input
            type="tel"
            id="emergencyContact1Phone"
            name="emergencyContact1Phone"
            value={formData.emergencyContact1Phone}
            onChange={handleInputChange}
            className="form-input"
            placeholder="+1234567890"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="emergencyContact1Relation">Relationship</label>
          <input
            type="text"
            id="emergencyContact1Relation"
            name="emergencyContact1Relation"
            value={formData.emergencyContact1Relation}
            onChange={handleInputChange}
            className="form-input"
            placeholder="Spouse, Parent, Friend"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="emergencyContact2">Contact 2 Name</label>
          <input
            type="text"
            id="emergencyContact2"
            name="emergencyContact2"
            value={formData.emergencyContact2}
            onChange={handleInputChange}
            className="form-input"
            placeholder="Emergency Contact"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="emergencyContact2Phone">Phone Number</label>
          <input
            type="tel"
            id="emergencyContact2Phone"
            name="emergencyContact2Phone"
            value={formData.emergencyContact2Phone}
            onChange={handleInputChange}
            className="form-input"
            placeholder="+1234567890"
            disabled={!isEditing}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="emergencyContact2Relation">Relationship</label>
          <input
            type="text"
            id="emergencyContact2Relation"
            name="emergencyContact2Relation"
            value={formData.emergencyContact2Relation}
            onChange={handleInputChange}
            className="form-input"
            placeholder="Spouse, Parent, Friend"
            disabled={!isEditing}
          />
        </div>
      </div>
    </div>
  );

  const renderAccountSettings = () => (
    <div className="profile-section">
      <div className="section-header">
        <h3>Account Settings</h3>
        <p>Manage your account preferences</p>
      </div>
      
      <div className="settings-grid">
        <div className="setting-card">
          <div className="setting-icon">🔒</div>
          <div className="setting-info">
            <h4>Change Password</h4>
            <p>Update your account password</p>
          </div>
          <button className="setting-action">Change</button>
        </div>
        
        <div className="setting-card">
          <div className="setting-icon">📧</div>
          <div className="setting-info">
            <h4>Email Notifications</h4>
            <p>Manage email preferences</p>
          </div>
          <button className="setting-action">Manage</button>
        </div>
        
        <div className="setting-card">
          <div className="setting-icon">🔔</div>
          <div className="setting-info">
            <h4>Push Notifications</h4>
            <p>Control app notifications</p>
          </div>
          <button className="setting-action">Configure</button>
        </div>
        
        <div className="setting-card">
          <div className="setting-icon">🌐</div>
          <div className="setting-info">
            <h4>Language & Region</h4>
            <p>Set your preferred language</p>
          </div>
          <button className="setting-action">Select</button>
        </div>
        
        <div className="setting-card">
          <div className="setting-icon">📊</div>
          <div className="setting-info">
            <h4>Export Data</h4>
            <p>Download all your health data</p>
          </div>
          <button 
            className="setting-action export"
            onClick={handleExportData}
          >
            Export
          </button>
        </div>
        
        <div className="setting-card danger">
          <div className="setting-icon">🗑️</div>
          <div className="setting-info">
            <h4>Delete Account</h4>
            <p>Permanently delete your account</p>
          </div>
          <button 
            className="setting-action delete"
            onClick={handleDeleteAccount}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );

  const renderHealthStats = () => (
    <div className="profile-stats-section">
      <h3>Health Statistics</h3>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">⚖️</div>
          <div className="stat-info">
            <h4>BMI</h4>
            <div className="stat-value">{healthStats.bmi || '--'}</div>
            <div className={`stat-category ${healthStats.bmiCategory?.toLowerCase()}`}>
              {healthStats.bmiCategory || 'N/A'}
            </div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">💧</div>
          <div className="stat-info">
            <h4>Water Intake</h4>
            <div className="stat-value">{healthStats.waterIntake}L</div>
            <div className="stat-progress">
              <div 
                className="progress-fill" 
                style={{ width: `${(healthStats.waterIntake / 3) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">🚶</div>
          <div className="stat-info">
            <h4>Steps Today</h4>
            <div className="stat-value">{healthStats.stepsToday.toLocaleString()}</div>
            <div className="stat-progress">
              <div 
                className="progress-fill" 
                style={{ width: `${(healthStats.stepsToday / 10000) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">🔥</div>
          <div className="stat-info">
            <h4>Calories Burned</h4>
            <div className="stat-value">{healthStats.caloriesBurned}</div>
            <div className="stat-label">Today</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">😴</div>
          <div className="stat-info">
            <h4>Sleep</h4>
            <div className="stat-value">{healthStats.sleepHours}h</div>
            <div className="stat-label">Last Night</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">❤️</div>
          <div className="stat-info">
            <h4>Heart Rate</h4>
            <div className="stat-value">72</div>
            <div className="stat-label">BPM (Resting)</div>
          </div>
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading your profile...</p>
      </div>
    );
  }

  return (
    <div className="profile-page">
      {/* Header */}
      <div className="profile-header">
        <div className="profile-info">
          <div className="profile-avatar-large">
            <img 
              src={getProfilePictureUrl()} 
              alt="Profile" 
              className="avatar-image"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = avatarService.getUserAvatar(formData.name || 'User');
              }}
            />
          </div>
          <div className="profile-details">
            <h1>{formData.name || user?.name || 'User'}</h1>
            <p className="profile-email">{user?.email}</p>
            <div className="profile-meta">
              <span className="meta-item">
                <span className="meta-icon">🎂</span>
                {formData.age ? `${formData.age} years` : 'Age not set'}
              </span>
              <span className="meta-item">
                <span className="meta-icon">🚻</span>
                {formData.gender || 'Gender not set'}
              </span>
              <span className="meta-item">
                <span className="meta-icon">📅</span>
                Member since {new Date(user?.$createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
        
        <div className="profile-actions">
          {isEditing ? (
            <>
              <button
                className="btn btn-primary"
                onClick={handleSaveProfile}
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <span className="spinner small"></span>
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => setIsEditing(false)}
                disabled={isSaving}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                className="btn btn-primary"
                onClick={() => setIsEditing(true)}
              >
                Edit Profile
              </button>
              <button
                className="btn btn-secondary"
                onClick={handleExportData}
              >
                Export Data
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stats Section */}
      {renderHealthStats()}

      {/* Tabs */}
      <div className="profile-tabs">
        <button
          className={`tab-btn ${activeTab === 'personal' ? 'active' : ''}`}
          onClick={() => setActiveTab('personal')}
        >
          <span className="tab-icon">👤</span>
          Personal
        </button>
        
        <button
          className={`tab-btn ${activeTab === 'health' ? 'active' : ''}`}
          onClick={() => setActiveTab('health')}
        >
          <span className="tab-icon">🏥</span>
          Health
        </button>
        
        <button
          className={`tab-btn ${activeTab === 'lifestyle' ? 'active' : ''}`}
          onClick={() => setActiveTab('lifestyle')}
        >
          <span className="tab-icon">🌱</span>
          Lifestyle
        </button>
        
        <button
          className={`tab-btn ${activeTab === 'goals' ? 'active' : ''}`}
          onClick={() => setActiveTab('goals')}
        >
          <span className="tab-icon">🎯</span>
          Goals
        </button>
        
        <button
          className={`tab-btn ${activeTab === 'emergency' ? 'active' : ''}`}
          onClick={() => setActiveTab('emergency')}
        >
          <span className="tab-icon">🚨</span>
          Emergency
        </button>
        
        <button
          className={`tab-btn ${activeTab === 'account' ? 'active' : ''}`}
          onClick={() => setActiveTab('account')}
        >
          <span className="tab-icon">⚙️</span>
          Account
        </button>
      </div>

      {/* Tab Content */}
      <div className="profile-content">
        {activeTab === 'personal' && renderPersonalInfo()}
        {activeTab === 'health' && renderHealthInfo()}
        {activeTab === 'lifestyle' && renderLifestyleInfo()}
        {activeTab === 'goals' && renderGoalsInfo()}
        {activeTab === 'emergency' && renderEmergencyContacts()}
        {activeTab === 'account' && renderAccountSettings()}
      </div>
    </div>
  );
};

export default Profile;