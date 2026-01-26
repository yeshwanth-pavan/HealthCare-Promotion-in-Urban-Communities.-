import React, { useState, useEffect } from 'react';
import { foodLogService, authService, storageService } from '../appwrite/config';
import './FoodLog.css';

const FoodLog = () => {
  const [foodLogs, setFoodLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [user, setUser] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMeal, setSelectedMeal] = useState('all');

  const [formData, setFormData] = useState({
    foodName: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    fiber: '',
    sugar: '',
    sodium: '',
    mealType: 'breakfast',
    portionSize: '',
    notes: '',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5),
    imageFile: null,
    imagePreview: null
  });

  const [errors, setErrors] = useState({});
  const [isUploading, setIsUploading] = useState(false);

  // Meal types
  const mealTypes = [
    { id: 'breakfast', name: 'Breakfast', icon: '🍳', color: '#F59E0B' },
    { id: 'lunch', name: 'Lunch', icon: '🍱', color: '#10B981' },
    { id: 'dinner', name: 'Dinner', icon: '🍽️', color: '#8B5CF6' },
    { id: 'snack', name: 'Snack', icon: '🍎', color: '#3B82F6' },
    { id: 'dessert', name: 'Dessert', icon: '🍰', color: '#EC4899' },
    { id: 'drink', name: 'Drink', icon: '🥤', color: '#06B6D4' }
  ];

  // Common foods for quick add
  const commonFoods = [
    { name: 'Apple', calories: 95, icon: '🍎', category: 'fruit' },
    { name: 'Banana', calories: 105, icon: '🍌', category: 'fruit' },
    { name: 'Chicken Breast', calories: 165, icon: '🍗', category: 'protein' },
    { name: 'Salmon', calories: 206, icon: '🐟', category: 'protein' },
    { name: 'Eggs', calories: 78, icon: '🥚', category: 'protein' },
    { name: 'Brown Rice', calories: 111, icon: '🍚', category: 'grain' },
    { name: 'Broccoli', calories: 55, icon: '🥦', category: 'vegetable' },
    { name: 'Avocado', calories: 234, icon: '🥑', category: 'fat' },
    { name: 'Greek Yogurt', calories: 100, icon: '🥛', category: 'dairy' },
    { name: 'Almonds', calories: 164, icon: '🌰', category: 'nuts' },
    { name: 'Oatmeal', calories: 158, icon: '🥣', category: 'grain' },
    { name: 'Spinach', calories: 7, icon: '🥬', category: 'vegetable' }
  ];

  // Filters
  const filters = [
    { id: 'all', label: 'All Meals', icon: '📊' },
    { id: 'today', label: 'Today', icon: '📌' },
    { id: 'week', label: 'This Week', icon: '📅' },
    { id: 'month', label: 'This Month', icon: '🗓️' },
    { id: 'breakfast', label: 'Breakfast', icon: '🍳' },
    { id: 'lunch', label: 'Lunch', icon: '🍱' },
    { id: 'dinner', label: 'Dinner', icon: '🍽️' }
  ];

  // Nutrition goals (in grams)
  const nutritionGoals = {
    calories: 2000,
    protein: 50,
    carbs: 250,
    fat: 70,
    fiber: 25
  };

  // Stats data
  const [stats, setStats] = useState({
    totalCalories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
    mealCount: 0,
    dailyGoalProgress: 0,
    calorieGoal: 2000
  });

  // Pie chart data for macronutrients
  const [macroData, setMacroData] = useState([
    { name: 'Protein', value: 0, color: '#10B981' },
    { name: 'Carbs', value: 0, color: '#3B82F6' },
    { name: 'Fat', value: 0, color: '#F59E0B' }
  ]);

  useEffect(() => {
    loadUserAndLogs();
  }, []);

  useEffect(() => {
    filterLogs();
    calculateStats();
  }, [foodLogs, activeFilter, selectedDate, selectedMeal, searchTerm]);

  const loadUserAndLogs = async () => {
    setIsLoading(true);
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      await loadFoodLogs(currentUser.$id);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadFoodLogs = async (userId) => {
    try {
      const response = await foodLogService.getUserFoodLogs(userId);
      const sortedLogs = response.documents.sort((a, b) => 
        new Date(b.date) - new Date(a.date)
      );
      setFoodLogs(sortedLogs);
    } catch (error) {
      console.error('Error loading food logs:', error);
    }
  };

  const filterLogs = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    let filtered = [...foodLogs];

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
      case 'breakfast':
      case 'lunch':
      case 'dinner':
        filtered = filtered.filter(log => log.mealType === activeFilter);
        break;
      default:
        // Show all
        break;
    }

    // Meal type filter
    if (selectedMeal !== 'all') {
      filtered = filtered.filter(log => log.mealType === selectedMeal);
    }

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(log => 
        log.foodName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.notes?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredLogs(filtered);
  };

  const calculateStats = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Filter logs for today
    const todaysLogs = foodLogs.filter(log => {
      const logDate = new Date(log.date);
      return logDate.toDateString() === today.toDateString();
    });

    const totalCalories = todaysLogs.reduce((sum, log) => sum + (log.calories || 0), 0);
    const protein = todaysLogs.reduce((sum, log) => sum + (log.protein || 0), 0);
    const carbs = todaysLogs.reduce((sum, log) => sum + (log.carbs || 0), 0);
    const fat = todaysLogs.reduce((sum, log) => sum + (log.fat || 0), 0);
    const fiber = todaysLogs.reduce((sum, log) => sum + (log.fiber || 0), 0);
    const mealCount = todaysLogs.length;
    
    const dailyGoalProgress = Math.min((totalCalories / stats.calorieGoal) * 100, 100);

    // Calculate macronutrient percentages for pie chart
    const totalMacros = protein + carbs + fat;
    const proteinPercent = totalMacros > 0 ? (protein / totalMacros) * 100 : 0;
    const carbsPercent = totalMacros > 0 ? (carbs / totalMacros) * 100 : 0;
    const fatPercent = totalMacros > 0 ? (fat / totalMacros) * 100 : 0;

    setMacroData([
      { name: 'Protein', value: proteinPercent, color: '#10B981' },
      { name: 'Carbs', value: carbsPercent, color: '#3B82F6' },
      { name: 'Fat', value: fatPercent, color: '#F59E0B' }
    ]);

    setStats({
      totalCalories,
      protein,
      carbs,
      fat,
      fiber,
      mealCount,
      dailyGoalProgress,
      calorieGoal: nutritionGoals.calories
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

    // Auto-calculate total calories from macros if not provided
    if ((name === 'protein' || name === 'carbs' || name === 'fat') && !formData.calories) {
      calculateCaloriesFromMacros();
    }
  };

  const handleImageUpload = (e) => {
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
      
      setFormData(prev => ({
        ...prev,
        imageFile: file
      }));

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          imagePreview: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const calculateCaloriesFromMacros = () => {
    const protein = parseFloat(formData.protein) || 0;
    const carbs = parseFloat(formData.carbs) || 0;
    const fat = parseFloat(formData.fat) || 0;
    
    // 4 calories per gram of protein/carbs, 9 calories per gram of fat
    const calculatedCalories = Math.round((protein * 4) + (carbs * 4) + (fat * 9));
    
    if (calculatedCalories > 0) {
      setFormData(prev => ({
        ...prev,
        calories: calculatedCalories.toString()
      }));
    }
  };

  const handleQuickAdd = (food) => {
    setFormData({
      ...formData,
      foodName: food.name,
      calories: food.calories.toString(),
      mealType: 'snack'
    });
    setShowForm(true);
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.foodName.trim()) {
      newErrors.foodName = 'Food name is required';
    }

    if (!formData.calories) {
      newErrors.calories = 'Calories are required';
    } else if (parseInt(formData.calories) <= 0) {
      newErrors.calories = 'Calories must be greater than 0';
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

    setIsUploading(true);

    try {
      let imageId = null;

      // Upload image if exists
      if (formData.imageFile && user) {
        const file = await storageService.uploadFoodImage(formData.imageFile, user.$id);
        imageId = file.$id;
      }

      // Combine date and time
      const foodDateTime = new Date(`${formData.date}T${formData.time}`);

      const foodData = {
        foodName: formData.foodName,
        calories: parseInt(formData.calories),
        protein: formData.protein ? parseFloat(formData.protein) : null,
        carbs: formData.carbs ? parseFloat(formData.carbs) : null,
        fat: formData.fat ? parseFloat(formData.fat) : null,
        fiber: formData.fiber ? parseFloat(formData.fiber) : null,
        sugar: formData.sugar ? parseFloat(formData.sugar) : null,
        sodium: formData.sodium ? parseFloat(formData.sodium) : null,
        mealType: formData.mealType,
        portionSize: formData.portionSize,
        notes: formData.notes,
        imageId: imageId,
        date: foodDateTime.toISOString()
      };

      if (isEditing && editingId) {
        // Update existing log
        await foodLogService.updateFoodLog(editingId, foodData);
        alert('Food log updated successfully!');
      } else {
        // Create new log
        await foodLogService.createFoodLog(user.$id, foodData);
        alert('Food logged successfully!');
      }

      // Reset form and reload logs
      resetForm();
      await loadFoodLogs(user.$id);

    } catch (error) {
      console.error('Error saving food log:', error);
      alert('Failed to save food log. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleEdit = (log) => {
    const logDate = new Date(log.date);
    const dateStr = logDate.toISOString().split('T')[0];
    const timeStr = logDate.toTimeString().slice(0, 5);

    setFormData({
      foodName: log.foodName || '',
      calories: log.calories?.toString() || '',
      protein: log.protein?.toString() || '',
      carbs: log.carbs?.toString() || '',
      fat: log.fat?.toString() || '',
      fiber: log.fiber?.toString() || '',
      sugar: log.sugar?.toString() || '',
      sodium: log.sodium?.toString() || '',
      mealType: log.mealType || 'breakfast',
      portionSize: log.portionSize || '',
      notes: log.notes || '',
      date: dateStr,
      time: timeStr,
      imageFile: null,
      imagePreview: log.imageId ? storageService.getFileUrl('food_images', log.imageId) : null
    });

    setIsEditing(true);
    setEditingId(log.$id);
    setShowForm(true);
  };

  const handleDelete = async (logId) => {
    if (window.confirm('Are you sure you want to delete this food log?')) {
      try {
        await foodLogService.deleteFoodLog(logId);
        alert('Food log deleted successfully!');
        await loadFoodLogs(user.$id);
      } catch (error) {
        console.error('Error deleting food log:', error);
        alert('Failed to delete food log. Please try again.');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      foodName: '',
      calories: '',
      protein: '',
      carbs: '',
      fat: '',
      fiber: '',
      sugar: '',
      sodium: '',
      mealType: 'breakfast',
      portionSize: '',
      notes: '',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().slice(0, 5),
      imageFile: null,
      imagePreview: null
    });
    setErrors({});
    setShowForm(false);
    setIsEditing(false);
    setEditingId(null);
  };

  const getMealIcon = (mealType) => {
    const meal = mealTypes.find(m => m.id === mealType);
    return meal ? meal.icon : '🍽️';
  };

  const getMealColor = (mealType) => {
    const meal = mealTypes.find(m => m.id === mealType);
    return meal ? meal.color : '#6B7280';
  };

  const getMealName = (mealType) => {
    const meal = mealTypes.find(m => m.id === mealType);
    return meal ? meal.name : mealType;
  };

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      }),
      time: date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      isToday: date.toDateString() === new Date().toDateString(),
      fullDate: date.toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    };
  };

  const renderStats = () => {
    const mealType = mealTypes.find(m => m.id === selectedMeal) || mealTypes[0];
    
    return (
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">🔥</div>
          <div className="stat-info">
            <h4>Calories</h4>
            <div className="stat-value">{stats.totalCalories.toLocaleString()}</div>
            <div className="stat-progress">
              <div 
                className="progress-fill" 
                style={{ width: `${stats.dailyGoalProgress}%` }}
              ></div>
            </div>
            <div className="stat-label">{stats.totalCalories} / {stats.calorieGoal} cal</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">🥩</div>
          <div className="stat-info">
            <h4>Protein</h4>
            <div className="stat-value">{stats.protein}g</div>
            <div className="stat-progress">
              <div 
                className="progress-fill protein" 
                style={{ width: `${(stats.protein / nutritionGoals.protein) * 100}%` }}
              ></div>
            </div>
            <div className="stat-label">{Math.round((stats.protein / nutritionGoals.protein) * 100)}% of goal</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">🍞</div>
          <div className="stat-info">
            <h4>Carbs</h4>
            <div className="stat-value">{stats.carbs}g</div>
            <div className="stat-progress">
              <div 
                className="progress-fill carbs" 
                style={{ width: `${(stats.carbs / nutritionGoals.carbs) * 100}%` }}
              ></div>
            </div>
            <div className="stat-label">{Math.round((stats.carbs / nutritionGoals.carbs) * 100)}% of goal</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">🥑</div>
          <div className="stat-info">
            <h4>Fat</h4>
            <div className="stat-value">{stats.fat}g</div>
            <div className="stat-progress">
              <div 
                className="progress-fill fat" 
                style={{ width: `${(stats.fat / nutritionGoals.fat) * 100}%` }}
              ></div>
            </div>
            <div className="stat-label">{Math.round((stats.fat / nutritionGoals.fat) * 100)}% of goal</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon" style={{ color: mealType.color }}>
            {mealType.icon}
          </div>
          <div className="stat-info">
            <h4>Meals</h4>
            <div className="stat-value">{stats.mealCount}</div>
            <div className="stat-label">Logged Today</div>
          </div>
        </div>
        
        <div className="stat-card macro-card">
          <div className="stat-icon">📊</div>
          <div className="stat-info">
            <h4>Macro Split</h4>
            <div className="macro-split">
              <div className="macro-item">
                <div className="macro-dot protein"></div>
                <span>Protein {Math.round(macroData[0].value)}%</span>
              </div>
              <div className="macro-item">
                <div className="macro-dot carbs"></div>
                <span>Carbs {Math.round(macroData[1].value)}%</span>
              </div>
              <div className="macro-item">
                <div className="macro-dot fat"></div>
                <span>Fat {Math.round(macroData[2].value)}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderCommonFoods = () => (
    <div className="common-foods-section">
      <h3>Quick Add Common Foods</h3>
      <div className="common-foods-grid">
        {commonFoods.map(food => (
          <button
            key={food.name}
            className="common-food-btn"
            onClick={() => handleQuickAdd(food)}
          >
            <span className="food-icon">{food.icon}</span>
            <span className="food-name">{food.name}</span>
            <span className="food-calories">{food.calories} cal</span>
          </button>
        ))}
      </div>
    </div>
  );

  const renderFoodForm = () => (
    <div className={`food-form-container ${showForm ? 'active' : ''}`}>
      <div className="form-header">
        <h3>{isEditing ? 'Edit Food Log' : 'Log New Food'}</h3>
        <button className="close-form" onClick={resetForm}>×</button>
      </div>
      
      <form onSubmit={handleSubmit} className="food-form">
        <div className="form-grid">
          <div className="form-group full-width">
            <label htmlFor="foodName">Food Name *</label>
            <input
              type="text"
              id="foodName"
              name="foodName"
              value={formData.foodName}
              onChange={handleInputChange}
              className={`form-input ${errors.foodName ? 'error' : ''}`}
              placeholder="What did you eat?"
            />
            {errors.foodName && <span className="error-message">{errors.foodName}</span>}
          </div>
          
          <div className="form-group">
            <label htmlFor="mealType">Meal Type</label>
            <select
              id="mealType"
              name="mealType"
              value={formData.mealType}
              onChange={handleInputChange}
              className="form-input"
            >
              {mealTypes.map(meal => (
                <option key={meal.id} value={meal.id}>
                  {meal.icon} {meal.name}
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label htmlFor="portionSize">Portion Size</label>
            <input
              type="text"
              id="portionSize"
              name="portionSize"
              value={formData.portionSize}
              onChange={handleInputChange}
              className="form-input"
              placeholder="e.g., 1 cup, 100g"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="calories">Calories *</label>
            <div className="input-with-unit">
              <input
                type="number"
                id="calories"
                name="calories"
                value={formData.calories}
                onChange={handleInputChange}
                className={`form-input ${errors.calories ? 'error' : ''}`}
                placeholder="0"
                min="0"
              />
              <span className="input-unit">cal</span>
            </div>
            {errors.calories && <span className="error-message">{errors.calories}</span>}
          </div>
          
          <div className="form-group">
            <label htmlFor="protein">Protein</label>
            <div className="input-with-unit">
              <input
                type="number"
                id="protein"
                name="protein"
                value={formData.protein}
                onChange={handleInputChange}
                className="form-input"
                placeholder="0"
                min="0"
                step="0.1"
              />
              <span className="input-unit">g</span>
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="carbs">Carbohydrates</label>
            <div className="input-with-unit">
              <input
                type="number"
                id="carbs"
                name="carbs"
                value={formData.carbs}
                onChange={handleInputChange}
                className="form-input"
                placeholder="0"
                min="0"
                step="0.1"
              />
              <span className="input-unit">g</span>
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="fat">Fat</label>
            <div className="input-with-unit">
              <input
                type="number"
                id="fat"
                name="fat"
                value={formData.fat}
                onChange={handleInputChange}
                className="form-input"
                placeholder="0"
                min="0"
                step="0.1"
              />
              <span className="input-unit">g</span>
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="fiber">Fiber</label>
            <div className="input-with-unit">
              <input
                type="number"
                id="fiber"
                name="fiber"
                value={formData.fiber}
                onChange={handleInputChange}
                className="form-input"
                placeholder="0"
                min="0"
                step="0.1"
              />
              <span className="input-unit">g</span>
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="sugar">Sugar</label>
            <div className="input-with-unit">
              <input
                type="number"
                id="sugar"
                name="sugar"
                value={formData.sugar}
                onChange={handleInputChange}
                className="form-input"
                placeholder="0"
                min="0"
                step="0.1"
              />
              <span className="input-unit">g</span>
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
            <label>Food Image</label>
            <div className="image-upload-section">
              {formData.imagePreview ? (
                <div className="image-preview">
                  <img src={formData.imagePreview} alt="Food preview" />
                  <button 
                    type="button" 
                    className="remove-image"
                    onClick={() => setFormData(prev => ({ ...prev, imagePreview: null, imageFile: null }))}
                  >
                    ×
                  </button>
                </div>
              ) : (
                <label className="upload-area">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <div className="upload-content">
                    <span className="upload-icon">📸</span>
                    <span className="upload-text">Upload Food Image</span>
                    <span className="upload-note">JPG, PNG or GIF. Max 5MB.</span>
                  </div>
                </label>
              )}
            </div>
          </div>
          
          <div className="form-group full-width">
            <label htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              className="form-textarea"
              placeholder="Any special preparation? How did it taste?"
              rows="3"
            />
          </div>
        </div>
        
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={resetForm}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isUploading}>
            {isUploading ? (
              <>
                <span className="spinner"></span>
                {isEditing ? 'Updating...' : 'Logging...'}
              </>
            ) : (
              isEditing ? 'Update Food Log' : 'Log Food'
            )}
          </button>
        </div>
      </form>
    </div>
  );

  const renderFoodCard = (log) => {
    const { date, time, isToday, fullDate } = formatDateTime(log.date);
    const mealColor = getMealColor(log.mealType);
    const mealIcon = getMealIcon(log.mealType);
    const mealName = getMealName(log.mealType);

    return (
      <div className="food-card" key={log.$id}>
        <div className="food-icon" style={{ backgroundColor: `${mealColor}20` }}>
          {mealIcon}
        </div>
        
        <div className="food-content">
          <div className="food-header">
            <div>
              <h4>{log.foodName}</h4>
              <div className="food-meta">
                <span className="meta-item" style={{ color: mealColor }}>
                  {mealIcon} {mealName}
                </span>
                <span className="meta-item">
                  <span className="meta-icon">🔥</span>
                  {log.calories?.toLocaleString() || 0} cal
                </span>
                {log.portionSize && (
                  <span className="meta-item">
                    <span className="meta-icon">⚖️</span>
                    {log.portionSize}
                  </span>
                )}
              </div>
            </div>
            <div className="food-date">
              <span className="date">{fullDate}</span>
              <span className="time">{time}</span>
              {isToday && <span className="today-badge">Today</span>}
            </div>
          </div>
          
          {/* Nutrition Info */}
          {(log.protein || log.carbs || log.fat) && (
            <div className="nutrition-info">
              <div className="nutrition-grid">
                {log.protein > 0 && (
                  <div className="nutrition-item">
                    <span className="nutrition-label">Protein</span>
                    <span className="nutrition-value">{log.protein}g</span>
                  </div>
                )}
                {log.carbs > 0 && (
                  <div className="nutrition-item">
                    <span className="nutrition-label">Carbs</span>
                    <span className="nutrition-value">{log.carbs}g</span>
                  </div>
                )}
                {log.fat > 0 && (
                  <div className="nutrition-item">
                    <span className="nutrition-label">Fat</span>
                    <span className="nutrition-value">{log.fat}g</span>
                  </div>
                )}
                {log.fiber > 0 && (
                  <div className="nutrition-item">
                    <span className="nutrition-label">Fiber</span>
                    <span className="nutrition-value">{log.fiber}g</span>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Food Image */}
          {log.imageId && (
            <div className="food-image">
              <img 
                src={storageService.getFileUrl('food_images', log.imageId)} 
                alt={log.foodName}
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}
          
          {log.notes && (
            <div className="food-notes">
              <span className="notes-label">Notes:</span>
              <p className="notes-content">{log.notes}</p>
            </div>
          )}
          
          <div className="food-actions">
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

  const renderMealTimeline = () => {
    const todayLogs = foodLogs.filter(log => {
      const logDate = new Date(log.date);
      return logDate.toDateString() === new Date().toDateString();
    }).sort((a, b) => new Date(a.date) - new Date(b.date));

    if (todayLogs.length === 0) return null;

    return (
      <div className="meal-timeline">
        <h3>Today's Meal Timeline</h3>
        <div className="timeline">
          {todayLogs.map((log, index) => {
            const { time } = formatDateTime(log.date);
            const mealColor = getMealColor(log.mealType);
            const mealIcon = getMealIcon(log.mealType);
            
            return (
              <div key={log.$id} className="timeline-item">
                <div className="timeline-marker" style={{ backgroundColor: mealColor }}>
                  {mealIcon}
                </div>
                <div className="timeline-content">
                  <div className="timeline-header">
                    <h4>{log.foodName}</h4>
                    <span className="timeline-time">{time}</span>
                  </div>
                  <div className="timeline-details">
                    <span className="calories">{log.calories} cal</span>
                    {log.portionSize && (
                      <span className="portion">• {log.portionSize}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading food logs...</p>
      </div>
    );
  }

  return (
    <div className="food-log-page">
      {/* Header */}
      <div className="food-header">
        <div>
          <h1>Food Log</h1>
          <p>Track your nutrition and meals</p>
        </div>
        <button 
          className="btn btn-primary new-food-btn"
          onClick={() => setShowForm(true)}
        >
          <span className="btn-icon">+</span>
          Log Food
        </button>
      </div>

      {/* Stats */}
      {renderStats()}

      {/* Common Foods */}
      {renderCommonFoods()}

      {/* Meal Timeline */}
      {renderMealTimeline()}

      {/* Filters & Search */}
      <div className="filters-section">
        <div className="filters-left">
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
          
          <div className="meal-filter">
            <label htmlFor="mealTypeFilter">Meal Type:</label>
            <select
              id="mealTypeFilter"
              value={selectedMeal}
              onChange={(e) => setSelectedMeal(e.target.value)}
              className="meal-select"
            >
              <option value="all">All Meals</option>
              {mealTypes.map(meal => (
                <option key={meal.id} value={meal.id}>
                  {meal.icon} {meal.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        
        <div className="search-box">
          <input
            type="text"
            placeholder="Search food or notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <button className="search-btn">🔍</button>
        </div>
      </div>

      {/* Food Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={resetForm}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            {renderFoodForm()}
          </div>
        </div>
      )}

      {/* Food Logs List */}
      <div className="food-list">
        <div className="section-header">
          <h3>Food History</h3>
          <span className="total-count">{filteredLogs.length} items</span>
        </div>
        
        {filteredLogs.length > 0 ? (
          <div className="food-grid">
            {filteredLogs.map(renderFoodCard)}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">🍽️</div>
            <h3>No food logged yet</h3>
            <p>
              {activeFilter === 'all' 
                ? "Start tracking your nutrition by logging your first meal!"
                : `No food found for ${activeFilter}.`
              }
            </p>
            <button 
              className="btn btn-primary"
              onClick={() => setShowForm(true)}
            >
              Log Your First Meal
            </button>
          </div>
        )}
      </div>

      {/* Nutrition Summary Footer */}
      <div className="nutrition-footer">
        <div className="nutrition-summary">
          <h4>Daily Nutrition Summary</h4>
          <div className="summary-grid">
            <div className="summary-item">
              <div className="summary-icon">🔥</div>
              <div className="summary-info">
                <span className="summary-label">Calories</span>
                <span className="summary-value">{stats.totalCalories} / {stats.calorieGoal}</span>
              </div>
            </div>
            
            <div className="summary-item">
              <div className="summary-icon protein">🥩</div>
              <div className="summary-info">
                <span className="summary-label">Protein</span>
                <span className="summary-value">{stats.protein}g</span>
              </div>
            </div>
            
            <div className="summary-item">
              <div className="summary-icon carbs">🍞</div>
              <div className="summary-info">
                <span className="summary-label">Carbs</span>
                <span className="summary-value">{stats.carbs}g</span>
              </div>
            </div>
            
            <div className="summary-item">
              <div className="summary-icon fat">🥑</div>
              <div className="summary-info">
                <span className="summary-label">Fat</span>
                <span className="summary-value">{stats.fat}g</span>
              </div>
            </div>
            
            <div className="summary-item">
              <div className="summary-icon">🥦</div>
              <div className="summary-info">
                <span className="summary-label">Fiber</span>
                <span className="summary-value">{stats.fiber}g</span>
              </div>
            </div>
            
            <div className="summary-item">
              <div className="summary-icon">📊</div>
              <div className="summary-info">
                <span className="summary-label">Meals</span>
                <span className="summary-value">{stats.mealCount}</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="macro-chart">
          <h4>Macronutrient Distribution</h4>
          <div className="pie-chart">
            <div className="pie-chart-svg">
              {macroData.map((macro, index) => (
                macro.value > 0 && (
                  <div
                    key={macro.name}
                    className="pie-segment"
                    style={{
                      backgroundColor: macro.color,
                      transform: `rotate(${macroData.slice(0, index).reduce((sum, m) => sum + m.value, 0) * 3.6}deg)`,
                      clipPath: `inset(0 0 0 50%)`
                    }}
                  ></div>
                )
              ))}
            </div>
            <div className="pie-legend">
              {macroData.map(macro => (
                <div key={macro.name} className="legend-item">
                  <div className="legend-color" style={{ backgroundColor: macro.color }}></div>
                  <span>{macro.name}: {Math.round(macro.value)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FoodLog;