// src/components/FoodUpload.js
import React, { useState, useRef, useEffect } from 'react';
import { authService, foodLogService, storageService } from '../appwrite/config';
import './FoodUpload.css';

const FoodUpload = () => {
  const [user, setUser] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [foodData, setFoodData] = useState({
    foodName: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    fiber: '',
    mealType: 'breakfast',
    quantity: 1,
    unit: 'serving',
    notes: ''
  });
  const [recentFoods, setRecentFoods] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const fileInputRef = useRef(null);

  // Common food database for suggestions
  const foodDatabase = [
    { name: 'Apple', calories: 95, protein: 0.5, carbs: 25, fat: 0.3, fiber: 4 },
    { name: 'Banana', calories: 105, protein: 1.3, carbs: 27, fat: 0.4, fiber: 3 },
    { name: 'Chicken Breast', calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0 },
    { name: 'Rice (Cooked)', calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4 },
    { name: 'Broccoli', calories: 55, protein: 3.7, carbs: 11, fat: 0.6, fiber: 5 },
    { name: 'Egg', calories: 78, protein: 6, carbs: 0.6, fat: 5, fiber: 0 },
    { name: 'Bread Slice', calories: 79, protein: 3, carbs: 15, fat: 1, fiber: 1 },
    { name: 'Milk (1 cup)', calories: 103, protein: 8, carbs: 12, fat: 2.4, fiber: 0 },
    { name: 'Salmon', calories: 206, protein: 22, carbs: 0, fat: 13, fiber: 0 },
    { name: 'Avocado', calories: 234, protein: 3, carbs: 12, fat: 21, fiber: 10 },
    { name: 'Oatmeal', calories: 158, protein: 6, carbs: 27, fat: 3, fiber: 4 },
    { name: 'Yogurt', calories: 149, protein: 8.5, carbs: 11, fat: 8, fiber: 0 },
    { name: 'Potato', calories: 163, protein: 4, carbs: 37, fat: 0.2, fiber: 4 },
    { name: 'Pasta', calories: 220, protein: 8, carbs: 43, fat: 1.3, fiber: 2.5 },
    { name: 'Spinach', calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2 }
  ];

  const mealTypes = [
    { value: 'breakfast', label: 'Breakfast', icon: '🍳' },
    { value: 'lunch', label: 'Lunch', icon: '🍱' },
    { value: 'dinner', label: 'Dinner', icon: '🍽️' },
    { value: 'snack', label: 'Snack', icon: '🍎' },
    { value: 'dessert', label: 'Dessert', icon: '🍰' },
    { value: 'beverage', label: 'Beverage', icon: '🥤' }
  ];

  const units = ['serving', 'grams', 'ml', 'piece', 'cup', 'tablespoon', 'teaspoon', 'bowl'];

  useEffect(() => {
    loadUser();
    loadRecentFoods();
  }, []);

  useEffect(() => {
    if (foodData.foodName) {
      searchFoodSuggestions(foodData.foodName);
    }
  }, [foodData.foodName]);

  const loadUser = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const loadRecentFoods = async () => {
    if (!user) return;
    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await foodLogService.getUserFoodLogs(user.$id, today);
      setRecentFoods(response.documents.slice(0, 5));
    } catch (error) {
      console.error('Error loading recent foods:', error);
    }
  };

  const handleImageSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        alert('Image size should be less than 5MB');
        return;
      }

      setSelectedImage(file);
      setPreviewUrl(URL.createObjectURL(file));
      analyzeFoodImage(file);
    }
  };

  const analyzeFoodImage = async (file) => {
    setAnalyzing(true);
    setAnalysisResult(null);

    // Simulate AI analysis delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // In a real app, this would call an AI/ML service
    // For demo, we'll simulate detection
    const mockResults = [
      {
        detected: true,
        foodName: 'Chicken Salad',
        confidence: 85,
        nutrients: {
          calories: 320,
          protein: 25,
          carbs: 12,
          fat: 18,
          fiber: 4
        }
      },
      {
        detected: false,
        message: 'Food detected! Please enter details below.'
      }
    ];

    const result = Math.random() > 0.5 ? mockResults[0] : mockResults[1];
    setAnalysisResult(result);

    if (result.detected) {
      setFoodData(prev => ({
        ...prev,
        foodName: result.foodName,
        calories: result.nutrients.calories,
        protein: result.nutrients.protein,
        carbs: result.nutrients.carbs,
        fat: result.nutrients.fat,
        fiber: result.nutrients.fiber
      }));
    }

    setAnalyzing(false);
  };

  const searchFoodSuggestions = (query) => {
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }

    const filtered = foodDatabase.filter(food =>
      food.name.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 5);

    setSuggestions(filtered);
  };

  const handleSuggestionClick = (food) => {
    setFoodData({
      ...foodData,
      foodName: food.name,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      fiber: food.fiber
    });
    setSuggestions([]);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFoodData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateTotalNutrition = () => {
    const quantity = parseFloat(foodData.quantity) || 1;
    return {
      calories: Math.round((parseFloat(foodData.calories) || 0) * quantity),
      protein: Math.round((parseFloat(foodData.protein) || 0) * quantity * 10) / 10,
      carbs: Math.round((parseFloat(foodData.carbs) || 0) * quantity * 10) / 10,
      fat: Math.round((parseFloat(foodData.fat) || 0) * quantity * 10) / 10,
      fiber: Math.round((parseFloat(foodData.fiber) || 0) * quantity * 10) / 10
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!user) {
      alert('Please log in to log food');
      return;
    }

    if (!foodData.foodName.trim()) {
      alert('Please enter food name');
      return;
    }

    setUploading(true);

    try {
      let imageUrl = null;
      
      // Upload image if selected
      if (selectedImage) {
        const uploadResult = await storageService.uploadFoodImage(selectedImage, user.$id);
        imageUrl = storageService.getFileUrl('food_images', uploadResult.$id);
      }

      const totalNutrition = calculateTotalNutrition();
      
      // Create food log
      await foodLogService.createFoodLog(user.$id, {
        foodName: foodData.foodName,
        calories: totalNutrition.calories,
        protein: totalNutrition.protein,
        carbs: totalNutrition.carbs,
        fat: totalNutrition.fat,
        fiber: totalNutrition.fiber,
        mealType: foodData.mealType,
        quantity: foodData.quantity,
        unit: foodData.unit,
        notes: foodData.notes,
        imageUrl: imageUrl,
        date: new Date().toISOString()
      });

      // Reset form
      setFoodData({
        foodName: '',
        calories: '',
        protein: '',
        carbs: '',
        fat: '',
        fiber: '',
        mealType: 'breakfast',
        quantity: 1,
        unit: 'serving',
        notes: ''
      });
      setSelectedImage(null);
      setPreviewUrl('');
      setAnalysisResult(null);

      // Reload recent foods
      await loadRecentFoods();

      // Show success
      showSuccessMessage();

    } catch (error) {
      console.error('Error logging food:', error);
      alert('Error logging food. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const showSuccessMessage = () => {
    const message = document.createElement('div');
    message.className = 'success-message';
    message.innerHTML = `
      <div class="success-content">
        <span class="success-icon">✅</span>
        <div>
          <h4>Food Logged Successfully!</h4>
          <p>Your food has been added to your daily log.</p>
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

  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  const removeImage = () => {
    setSelectedImage(null);
    setPreviewUrl('');
    setAnalysisResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getMealIcon = (mealType) => {
    const meal = mealTypes.find(m => m.value === mealType);
    return meal ? meal.icon : '🍽️';
  };

  const totalNutrition = calculateTotalNutrition();

  return (
    <div className="food-upload-container">
      <div className="upload-header">
        <h2>
          <span className="header-icon">📸</span>
          Upload & Log Food
        </h2>
        <p className="header-subtitle">
          Take a photo or manually enter your meal details
        </p>
      </div>

      <div className="upload-methods">
        {/* Image Upload Section */}
        <div className="method-section image-upload">
          <h3>
            <span className="method-icon">📷</span>
            Snap & Analyze
          </h3>
          <p className="method-description">
            Take a photo of your food for automatic calorie estimation
          </p>

          <div 
            className={`upload-area ${previewUrl ? 'has-image' : ''}`}
            onClick={previewUrl ? null : triggerFileInput}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageSelect}
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
            />

            {previewUrl ? (
              <div className="image-preview">
                <img src={previewUrl} alt="Food preview" />
                <button className="remove-image" onClick={removeImage}>
                  ×
                </button>
              </div>
            ) : (
              <div className="upload-placeholder">
                <div className="placeholder-icon">📸</div>
                <p>Click to take photo or choose image</p>
                <p className="placeholder-hint">Supports JPG, PNG (Max 5MB)</p>
              </div>
            )}
          </div>

          {analyzing && (
            <div className="analysis-progress">
              <div className="progress-spinner"></div>
              <p>Analyzing food image...</p>
              <p className="progress-hint">Detecting food items and estimating nutrition</p>
            </div>
          )}

          {analysisResult && (
            <div className={`analysis-result ${analysisResult.detected ? 'success' : 'info'}`}>
              {analysisResult.detected ? (
                <>
                  <div className="result-header">
                    <span className="result-icon">✅</span>
                    <h4>Food Detected: {analysisResult.foodName}</h4>
                    <span className="confidence">{(analysisResult.confidence)}% confidence</span>
                  </div>
                  <div className="detected-nutrients">
                    <div className="nutrient">
                      <span className="label">Calories</span>
                      <span className="value">{analysisResult.nutrients.calories}</span>
                    </div>
                    <div className="nutrient">
                      <span className="label">Protein</span>
                      <span className="value">{analysisResult.nutrients.protein}g</span>
                    </div>
                    <div className="nutrient">
                      <span className="label">Carbs</span>
                      <span className="value">{analysisResult.nutrients.carbs}g</span>
                    </div>
                    <div className="nutrient">
                      <span className="label">Fat</span>
                      <span className="value">{analysisResult.nutrients.fat}g</span>
                    </div>
                  </div>
                  <p className="result-note">Adjust values below if needed</p>
                </>
              ) : (
                <>
                  <div className="result-header">
                    <span className="result-icon">🔍</span>
                    <h4>Food Detected</h4>
                  </div>
                  <p>{analysisResult.message}</p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Manual Entry Section */}
        <div className="method-section manual-entry">
          <h3>
            <span className="method-icon">📝</span>
            Manual Entry
          </h3>
          <p className="method-description">
            Enter food details manually or select from suggestions
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              {/* Food Name with Suggestions */}
              <div className="form-group">
                <label htmlFor="foodName">
                  <span className="label-icon">🍎</span>
                  Food Name *
                </label>
                <input
                  type="text"
                  id="foodName"
                  name="foodName"
                  value={foodData.foodName}
                  onChange={handleInputChange}
                  placeholder="e.g., Chicken Salad, Apple, Rice"
                  required
                  autoComplete="off"
                />
                
                {suggestions.length > 0 && (
                  <div className="suggestions-dropdown">
                    {suggestions.map((food, index) => (
                      <div
                        key={index}
                        className="suggestion-item"
                        onClick={() => handleSuggestionClick(food)}
                      >
                        <span className="suggestion-name">{food.name}</span>
                        <span className="suggestion-calories">{food.calories} cal</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Meal Type */}
              <div className="form-group">
                <label htmlFor="mealType">
                  <span className="label-icon">⏰</span>
                  Meal Type
                </label>
                <div className="meal-type-buttons">
                  {mealTypes.map((meal) => (
                    <button
                      key={meal.value}
                      type="button"
                      className={`meal-btn ${foodData.mealType === meal.value ? 'active' : ''}`}
                      onClick={() => setFoodData({...foodData, mealType: meal.value})}
                    >
                      <span className="meal-icon">{meal.icon}</span>
                      <span className="meal-label">{meal.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity */}
              <div className="form-group quantity-group">
                <label htmlFor="quantity">
                  <span className="label-icon">⚖️</span>
                  Quantity
                </label>
                <div className="quantity-inputs">
                  <input
                    type="number"
                    id="quantity"
                    name="quantity"
                    value={foodData.quantity}
                    onChange={handleInputChange}
                    min="0.1"
                    step="0.1"
                    placeholder="1"
                  />
                  <select
                    name="unit"
                    value={foodData.unit}
                    onChange={handleInputChange}
                  >
                    {units.map((unit) => (
                      <option key={unit} value={unit}>{unit}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Nutrition Inputs */}
              <div className="nutrition-grid">
                <div className="nutrition-input">
                  <label htmlFor="calories">
                    <span className="nutrient-icon">🔥</span>
                    Calories
                  </label>
                  <input
                    type="number"
                    id="calories"
                    name="calories"
                    value={foodData.calories}
                    onChange={handleInputChange}
                    placeholder="e.g., 250"
                  />
                </div>

                <div className="nutrition-input">
                  <label htmlFor="protein">
                    <span className="nutrient-icon">💪</span>
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    id="protein"
                    name="protein"
                    value={foodData.protein}
                    onChange={handleInputChange}
                    placeholder="e.g., 20"
                  />
                </div>

                <div className="nutrition-input">
                  <label htmlFor="carbs">
                    <span className="nutrient-icon">🍚</span>
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    id="carbs"
                    name="carbs"
                    value={foodData.carbs}
                    onChange={handleInputChange}
                    placeholder="e.g., 30"
                  />
                </div>

                <div className="nutrition-input">
                  <label htmlFor="fat">
                    <span className="nutrient-icon">🥑</span>
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    id="fat"
                    name="fat"
                    value={foodData.fat}
                    onChange={handleInputChange}
                    placeholder="e.g., 10"
                  />
                </div>
              </div>

              {/* Notes */}
              <div className="form-group full-width">
                <label htmlFor="notes">
                  <span className="label-icon">📝</span>
                  Notes (Optional)
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  value={foodData.notes}
                  onChange={handleInputChange}
                  placeholder="Add any special notes about this meal..."
                  rows="3"
                />
              </div>
            </div>

            {/* Nutrition Summary */}
            <div className="nutrition-summary">
              <h4>Nutrition Summary</h4>
              <div className="summary-values">
                <div className="summary-item">
                  <span className="summary-label">Total Calories</span>
                  <span className="summary-value highlight">{totalNutrition.calories} cal</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Protein</span>
                  <span className="summary-value">{totalNutrition.protein}g</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Carbs</span>
                  <span className="summary-value">{totalNutrition.carbs}g</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Fat</span>
                  <span className="summary-value">{totalNutrition.fat}g</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Fiber</span>
                  <span className="summary-value">{totalNutrition.fiber}g</span>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button 
              type="submit" 
              className="submit-btn"
              disabled={uploading || !foodData.foodName.trim()}
            >
              {uploading ? (
                <>
                  <span className="spinner"></span>
                  Logging Food...
                </>
              ) : (
                <>
                  <span className="btn-icon">✅</span>
                  Log This Meal
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Recent Foods Section */}
      {recentFoods.length > 0 && (
        <div className="recent-foods-section">
          <h3>
            <span className="section-icon">🕒</span>
            Recently Logged Foods
          </h3>
          <div className="recent-foods-grid">
            {recentFoods.map((food, index) => (
              <div key={index} className="recent-food-card">
                <div className="food-icon">{getMealIcon(food.mealType)}</div>
                <div className="food-info">
                  <h4 className="food-name">{food.foodName}</h4>
                  <p className="food-details">
                    {food.quantity} {food.unit} • {food.calories} cal
                  </p>
                </div>
                <div className="food-calories">{food.calories} cal</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tips Section */}
      <div className="tips-section">
        <h3>
          <span className="tips-icon">💡</span>
          Tips for Better Tracking
        </h3>
        <div className="tips-grid">
          <div className="tip-card">
            <div className="tip-icon">📸</div>
            <h4>Use Clear Photos</h4>
            <p>Take photos in good lighting for better food recognition</p>
          </div>
          <div className="tip-card">
            <div className="tip-icon">⚖️</div>
            <h4>Be Specific</h4>
            <p>Include portion sizes and preparation methods</p>
          </div>
          <div className="tip-card">
            <div className="tip-icon">⏰</div>
            <h4>Log Immediately</h4>
            <p>Log meals right after eating for best accuracy</p>
          </div>
          <div className="tip-card">
            <div className="tip-icon">🔍</div>
            <h4>Verify Estimates</h4>
            <p>Always verify AI estimates with nutrition labels</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FoodUpload;