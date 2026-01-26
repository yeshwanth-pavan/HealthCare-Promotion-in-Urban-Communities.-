import React, { useState, useEffect } from 'react';
import { 
  foodLogService, 
  exerciseLogService, 
  healthMetricsService, 
  authService 
} from '../appwrite/config';
import './Reports.css';

const Reports = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);
  
  // Date range
  const [dateRange, setDateRange] = useState('week');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Data states
  const [foodLogs, setFoodLogs] = useState([]);
  const [exerciseLogs, setExerciseLogs] = useState([]);
  const [healthMetrics, setHealthMetrics] = useState([]);
  
  // Statistics
  const [stats, setStats] = useState({
    // Overview
    totalCaloriesConsumed: 0,
    totalCaloriesBurned: 0,
    netCalories: 0,
    avgDailyCalories: 0,
    avgExerciseDuration: 0,
    mealsLogged: 0,
    exercisesLogged: 0,
    
    // Nutrition
    avgProtein: 0,
    avgCarbs: 0,
    avgFat: 0,
    avgFiber: 0,
    topFoods: [],
    
    // Fitness
    totalExerciseTime: 0,
    avgHeartRate: 0,
    totalDistance: 0,
    topActivities: [],
    
    // Health
    avgWeight: 0,
    avgBMI: 0,
    avgSleep: 0,
    avgWater: 0,
    weightChange: 0
  });
  
  // Chart data
  const [calorieChartData, setCalorieChartData] = useState([]);
  const [macroChartData, setMacroChartData] = useState([]);
  const [activityChartData, setActivityChartData] = useState([]);
  const [weightChartData, setWeightChartData] = useState([]);
  const [sleepChartData, setSleepChartData] = useState([]);

  useEffect(() => {
    initializeDates();
    loadUserAndData();
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [dateRange, startDate, endDate, user]);

  const initializeDates = () => {
    const end = new Date();
    const start = new Date();
    
    switch(dateRange) {
      case 'week':
        start.setDate(end.getDate() - 7);
        break;
      case 'month':
        start.setMonth(end.getMonth() - 1);
        break;
      case 'quarter':
        start.setMonth(end.getMonth() - 3);
        break;
      case 'year':
        start.setFullYear(end.getFullYear() - 1);
        break;
      default:
        start.setDate(end.getDate() - 7);
    }
    
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  };

  const loadUserAndData = async () => {
    setIsLoading(true);
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error('Error loading user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadData = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      // Load all data
      const [foodData, exerciseData, metricsData] = await Promise.all([
        foodLogService.getUserFoodLogs(user.$id),
        exerciseLogService.getUserExerciseLogs(user.$id),
        healthMetricsService.getUserHealthMetrics(user.$id)
      ]);
      
      setFoodLogs(foodData.documents);
      setExerciseLogs(exerciseData.documents);
      setHealthMetrics(metricsData.documents);
      
      // Filter data by date range
      const filteredFoodLogs = filterByDateRange(foodData.documents);
      const filteredExerciseLogs = filterByDateRange(exerciseData.documents);
      const filteredMetrics = filterByDateRange(metricsData.documents);
      
      // Calculate statistics
      calculateStats(filteredFoodLogs, filteredExerciseLogs, filteredMetrics);
      
      // Generate chart data
      generateChartData(filteredFoodLogs, filteredExerciseLogs, filteredMetrics);
      
    } catch (error) {
      console.error('Error loading report data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterByDateRange = (data) => {
    if (!startDate || !endDate) return data;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    
    return data.filter(item => {
      const itemDate = new Date(item.date || item.createdAt || item.recordedAt);
      return itemDate >= start && itemDate <= end;
    });
  };

  const calculateStats = (foodLogs, exerciseLogs, healthMetrics) => {
    // Calculate nutrition stats
    const totalCaloriesConsumed = foodLogs.reduce((sum, log) => sum + (log.calories || 0), 0);
    const totalCaloriesBurned = exerciseLogs.reduce((sum, log) => sum + (log.caloriesBurned || 0), 0);
    const netCalories = totalCaloriesConsumed - totalCaloriesBurned;
    
    // Calculate averages
    const daysInRange = Math.max(1, Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)));
    const avgDailyCalories = Math.round(totalCaloriesConsumed / daysInRange);
    const avgExerciseDuration = exerciseLogs.length > 0 
      ? exerciseLogs.reduce((sum, log) => sum + (log.duration || 0), 0) / exerciseLogs.length 
      : 0;
    
    // Nutrition averages
    const avgProtein = foodLogs.length > 0 
      ? foodLogs.reduce((sum, log) => sum + (log.protein || 0), 0) / foodLogs.length 
      : 0;
    const avgCarbs = foodLogs.length > 0 
      ? foodLogs.reduce((sum, log) => sum + (log.carbs || 0), 0) / foodLogs.length 
      : 0;
    const avgFat = foodLogs.length > 0 
      ? foodLogs.reduce((sum, log) => sum + (log.fat || 0), 0) / foodLogs.length 
      : 0;
    const avgFiber = foodLogs.length > 0 
      ? foodLogs.reduce((sum, log) => sum + (log.fiber || 0), 0) / foodLogs.length 
      : 0;
    
    // Top foods (by frequency)
    const foodCounts = {};
    foodLogs.forEach(log => {
      foodCounts[log.foodName] = (foodCounts[log.foodName] || 0) + 1;
    });
    const topFoods = Object.entries(foodCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([food, count]) => ({ food, count }));
    
    // Fitness stats
    const totalExerciseTime = exerciseLogs.reduce((sum, log) => sum + (log.duration || 0), 0);
    const avgHeartRate = exerciseLogs.length > 0 
      ? exerciseLogs.reduce((sum, log) => sum + (log.heartRate || 0), 0) / exerciseLogs.filter(log => log.heartRate).length 
      : 0;
    const totalDistance = exerciseLogs.reduce((sum, log) => sum + (log.distance || 0), 0);
    
    // Top activities
    const activityCounts = {};
    exerciseLogs.forEach(log => {
      activityCounts[log.activity] = (activityCounts[log.activity] || 0) + 1;
    });
    const topActivities = Object.entries(activityCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([activity, count]) => ({ activity, count }));
    
    // Health metrics
    const weightMetrics = healthMetrics.filter(m => m.metricType === 'weight');
    const sleepMetrics = healthMetrics.filter(m => m.metricType === 'sleep');
    const waterMetrics = healthMetrics.filter(m => m.metricType === 'water');
    
    const avgWeight = weightMetrics.length > 0 
      ? weightMetrics.reduce((sum, m) => sum + (m.value || 0), 0) / weightMetrics.length 
      : 0;
    
    const avgSleep = sleepMetrics.length > 0 
      ? sleepMetrics.reduce((sum, m) => sum + (m.value || 0), 0) / sleepMetrics.length 
      : 0;
    
    const avgWater = waterMetrics.length > 0 
      ? waterMetrics.reduce((sum, m) => sum + (m.value || 0), 0) / waterMetrics.length 
      : 0;
    
    // Calculate weight change
    let weightChange = 0;
    if (weightMetrics.length >= 2) {
      const sortedWeights = weightMetrics.sort((a, b) => new Date(a.date) - new Date(b.date));
      const firstWeight = sortedWeights[0].value;
      const lastWeight = sortedWeights[sortedWeights.length - 1].value;
      weightChange = lastWeight - firstWeight;
    }
    
    // Calculate BMI if height is available (you would get this from user profile)
    const height = 170; // Default height in cm - get from user profile in production
    const avgBMI = avgWeight > 0 ? (avgWeight / ((height/100) ** 2)).toFixed(1) : 0;

    setStats({
      totalCaloriesConsumed,
      totalCaloriesBurned,
      netCalories,
      avgDailyCalories,
      avgExerciseDuration: Math.round(avgExerciseDuration),
      mealsLogged: foodLogs.length,
      exercisesLogged: exerciseLogs.length,
      
      avgProtein: Math.round(avgProtein * 10) / 10,
      avgCarbs: Math.round(avgCarbs * 10) / 10,
      avgFat: Math.round(avgFat * 10) / 10,
      avgFiber: Math.round(avgFiber * 10) / 10,
      topFoods,
      
      totalExerciseTime,
      avgHeartRate: Math.round(avgHeartRate),
      totalDistance: Math.round(totalDistance * 10) / 10,
      topActivities,
      
      avgWeight: Math.round(avgWeight * 10) / 10,
      avgBMI: parseFloat(avgBMI),
      avgSleep: Math.round(avgSleep * 10) / 10,
      avgWater: Math.round(avgWater * 10) / 10,
      weightChange: Math.round(weightChange * 10) / 10
    });
  };

  const generateChartData = (foodLogs, exerciseLogs, healthMetrics) => {
    // Generate daily calorie data
    const calorieData = generateDailyData(foodLogs, exerciseLogs);
    setCalorieChartData(calorieData);
    
    // Generate macro data
    const macroData = generateMacroData(foodLogs);
    setMacroChartData(macroData);
    
    // Generate activity data
    const activityData = generateActivityData(exerciseLogs);
    setActivityChartData(activityData);
    
    // Generate weight data
    const weightData = generateWeightData(healthMetrics);
    setWeightChartData(weightData);
    
    // Generate sleep data
    const sleepData = generateSleepData(healthMetrics);
    setSleepChartData(sleepData);
  };

  const generateDailyData = (foodLogs, exerciseLogs) => {
    const data = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    // Group by day
    const dailyCalories = {};
    const dailyExercise = {};
    
    foodLogs.forEach(log => {
      const date = new Date(log.date).toISOString().split('T')[0];
      dailyCalories[date] = (dailyCalories[date] || 0) + (log.calories || 0);
    });
    
    exerciseLogs.forEach(log => {
      const date = new Date(log.date).toISOString().split('T')[0];
      dailyExercise[date] = (dailyExercise[date] || 0) + (log.caloriesBurned || 0);
    });
    
    // Generate data for each day in range
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      
      data.push({
        date: dayName,
        fullDate: dateStr,
        caloriesConsumed: dailyCalories[dateStr] || 0,
        caloriesBurned: dailyExercise[dateStr] || 0,
        netCalories: (dailyCalories[dateStr] || 0) - (dailyExercise[dateStr] || 0)
      });
    }
    
    return data;
  };

  const generateMacroData = (foodLogs) => {
    const totalProtein = foodLogs.reduce((sum, log) => sum + (log.protein || 0), 0);
    const totalCarbs = foodLogs.reduce((sum, log) => sum + (log.carbs || 0), 0);
    const totalFat = foodLogs.reduce((sum, log) => sum + (log.fat || 0), 0);
    const totalFiber = foodLogs.reduce((sum, log) => sum + (log.fiber || 0), 0);
    
    return [
      { name: 'Protein', value: totalProtein, color: '#10B981' },
      { name: 'Carbs', value: totalCarbs, color: '#3B82F6' },
      { name: 'Fat', value: totalFat, color: '#F59E0B' },
      { name: 'Fiber', value: totalFiber, color: '#8B5CF6' }
    ];
  };

  const generateActivityData = (exerciseLogs) => {
    const activityTypes = {};
    
    exerciseLogs.forEach(log => {
      activityTypes[log.activity] = (activityTypes[log.activity] || 0) + (log.duration || 0);
    });
    
    return Object.entries(activityTypes)
      .map(([activity, duration]) => ({
        activity,
        duration,
        icon: getActivityIcon(activity)
      }))
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 8);
  };

  const generateWeightData = (healthMetrics) => {
    const weightMetrics = healthMetrics
      .filter(m => m.metricType === 'weight')
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-10); // Last 10 measurements
    
    return weightMetrics.map(metric => ({
      date: new Date(metric.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      weight: metric.value
    }));
  };

  const generateSleepData = (healthMetrics) => {
    const sleepMetrics = healthMetrics
      .filter(m => m.metricType === 'sleep')
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-7); // Last 7 days
    
    return sleepMetrics.map(metric => ({
      date: new Date(metric.date).toLocaleDateString('en-US', { weekday: 'short' }),
      hours: metric.value
    }));
  };

  const getActivityIcon = (activity) => {
    const icons = {
      'walking': '🚶',
      'running': '🏃',
      'cycling': '🚴',
      'swimming': '🏊',
      'yoga': '🧘',
      'strength': '💪',
      'hiit': '⚡',
      'dance': '💃',
      'hiking': '🥾',
      'tennis': '🎾',
      'basketball': '🏀',
      'football': '⚽'
    };
    return icons[activity] || '🏃';
  };

  const handleDateRangeChange = (range) => {
    setDateRange(range);
  };

  const handleExportReport = () => {
    const reportData = {
      dateRange: `${startDate} to ${endDate}`,
      generatedAt: new Date().toISOString(),
      statistics: stats,
      charts: {
        calorieChartData,
        macroChartData,
        activityChartData,
        weightChartData,
        sleepChartData
      }
    };
    
    // Convert to JSON and download
    const dataStr = JSON.stringify(reportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `health-report-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    alert('Report exported successfully!');
  };

  const handlePrintReport = () => {
    window.print();
  };

  const renderOverviewTab = () => (
    <div className="overview-tab">
      {/* Summary Cards */}
      <div className="summary-grid">
        <div className="summary-card primary">
          <div className="summary-icon">🔥</div>
          <div className="summary-content">
            <h4>Net Calories</h4>
            <div className="summary-value">{stats.netCalories}</div>
            <div className="summary-detail">
              <span>Consumed: {stats.totalCaloriesConsumed}</span>
              <span>Burned: {stats.totalCaloriesBurned}</span>
            </div>
          </div>
        </div>
        
        <div className="summary-card success">
          <div className="summary-icon">🍽️</div>
          <div className="summary-content">
            <h4>Meals Logged</h4>
            <div className="summary-value">{stats.mealsLogged}</div>
            <div className="summary-detail">
              <span>Avg Daily: {stats.avgDailyCalories} cal</span>
            </div>
          </div>
        </div>
        
        <div className="summary-card warning">
          <div className="summary-icon">🏃</div>
          <div className="summary-content">
            <h4>Exercises Logged</h4>
            <div className="summary-value">{stats.exercisesLogged}</div>
            <div className="summary-detail">
              <span>Avg Duration: {stats.avgExerciseDuration} min</span>
            </div>
          </div>
        </div>
        
        <div className="summary-card info">
          <div className="summary-icon">⚖️</div>
          <div className="summary-content">
            <h4>Weight Change</h4>
            <div className="summary-value" style={{ color: stats.weightChange >= 0 ? '#EF4444' : '#10B981' }}>
              {stats.weightChange > 0 ? '+' : ''}{stats.weightChange} kg
            </div>
            <div className="summary-detail">
              <span>Avg Weight: {stats.avgWeight} kg</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="charts-row">
        <div className="chart-card">
          <h4>Daily Calorie Balance</h4>
          <div className="chart-container">
            <div className="bar-chart">
              {calorieChartData.slice(-7).map((day, index) => (
                <div key={index} className="bar-group">
                  <div className="bar-label">{day.date}</div>
                  <div className="bars">
                    <div 
                      className="bar consumed" 
                      style={{ height: `${Math.min(day.caloriesConsumed / 3000 * 100, 100)}%` }}
                      title={`Consumed: ${day.caloriesConsumed} cal`}
                    ></div>
                    <div 
                      className="bar burned" 
                      style={{ height: `${Math.min(day.caloriesBurned / 1500 * 100, 100)}%` }}
                      title={`Burned: ${day.caloriesBurned} cal`}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="chart-legend">
              <div className="legend-item">
                <div className="legend-dot consumed"></div>
                <span>Calories Consumed</span>
              </div>
              <div className="legend-item">
                <div className="legend-dot burned"></div>
                <span>Calories Burned</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="chart-card">
          <h4>Macronutrient Distribution</h4>
          <div className="chart-container">
            <div className="pie-chart">
              {macroChartData.filter(m => m.value > 0).map((macro, index) => (
                <div
                  key={macro.name}
                  className="pie-segment"
                  style={{
                    backgroundColor: macro.color,
                    transform: `rotate(${macroChartData.slice(0, index).reduce((sum, m) => sum + m.value, 0) * 3.6}deg)`,
                    clipPath: `inset(0 0 0 50%)`
                  }}
                ></div>
              ))}
            </div>
            <div className="chart-legend">
              {macroChartData.filter(m => m.value > 0).map(macro => (
                <div key={macro.name} className="legend-item">
                  <div className="legend-dot" style={{ backgroundColor: macro.color }}></div>
                  <span>{macro.name}: {Math.round(macro.value)}g</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Top Lists */}
      <div className="lists-row">
        <div className="list-card">
          <h4>Most Frequent Foods</h4>
          <div className="list-container">
            {stats.topFoods.length > 0 ? (
              <div className="ranked-list">
                {stats.topFoods.map((item, index) => (
                  <div key={index} className="ranked-item">
                    <div className="rank">#{index + 1}</div>
                    <div className="item-content">
                      <div className="item-name">{item.food}</div>
                      <div className="item-count">{item.count} times</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-list">No food data available</div>
            )}
          </div>
        </div>
        
        <div className="list-card">
          <h4>Most Frequent Activities</h4>
          <div className="list-container">
            {stats.topActivities.length > 0 ? (
              <div className="ranked-list">
                {stats.topActivities.map((item, index) => (
                  <div key={index} className="ranked-item">
                    <div className="rank">#{index + 1}</div>
                    <div className="item-content">
                      <div className="item-name">
                        <span className="activity-icon">{getActivityIcon(item.activity)}</span>
                        {item.activity}
                      </div>
                      <div className="item-count">{item.count} times</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-list">No exercise data available</div>
            )}
          </div>
        </div>
        
        <div className="list-card">
          <h4>Health Metrics</h4>
          <div className="metrics-grid">
            <div className="metric-item">
              <div className="metric-icon">⚖️</div>
              <div className="metric-info">
                <div className="metric-label">Avg Weight</div>
                <div className="metric-value">{stats.avgWeight} kg</div>
              </div>
            </div>
            
            <div className="metric-item">
              <div className="metric-icon">📊</div>
              <div className="metric-info">
                <div className="metric-label">Avg BMI</div>
                <div className="metric-value">{stats.avgBMI}</div>
              </div>
            </div>
            
            <div className="metric-item">
              <div className="metric-icon">😴</div>
              <div className="metric-info">
                <div className="metric-label">Avg Sleep</div>
                <div className="metric-value">{stats.avgSleep} hrs</div>
              </div>
            </div>
            
            <div className="metric-item">
              <div className="metric-icon">💧</div>
              <div className="metric-info">
                <div className="metric-label">Avg Water</div>
                <div className="metric-value">{stats.avgWater} L</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderNutritionTab = () => (
    <div className="nutrition-tab">
      <div className="nutrition-stats">
        <div className="stat-row">
          <div className="stat-item">
            <h4>Average Daily Nutrition</h4>
            <div className="macro-stats">
              <div className="macro-stat">
                <div className="macro-label protein">Protein</div>
                <div className="macro-value">{stats.avgProtein}g</div>
              </div>
              <div className="macro-stat">
                <div className="macro-label carbs">Carbs</div>
                <div className="macro-value">{stats.avgCarbs}g</div>
              </div>
              <div className="macro-stat">
                <div className="macro-label fat">Fat</div>
                <div className="macro-value">{stats.avgFat}g</div>
              </div>
              <div className="macro-stat">
                <div className="macro-label fiber">Fiber</div>
                <div className="macro-value">{stats.avgFiber}g</div>
              </div>
            </div>
          </div>
          
          <div className="stat-item">
            <h4>Calorie Summary</h4>
            <div className="calorie-summary">
              <div className="calorie-item">
                <span className="calorie-label">Total Consumed:</span>
                <span className="calorie-value">{stats.totalCaloriesConsumed} cal</span>
              </div>
              <div className="calorie-item">
                <span className="calorie-label">Daily Average:</span>
                <span className="calorie-value">{stats.avgDailyCalories} cal</span>
              </div>
              <div className="calorie-item">
                <span className="calorie-label">Meals Logged:</span>
                <span className="calorie-value">{stats.mealsLogged}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="nutrition-charts">
        <div className="chart-card full-width">
          <h4>Nutrition Trends</h4>
          <div className="trend-chart">
            <div className="trend-lines">
              {macroChartData.map(macro => (
                <div key={macro.name} className="trend-line">
                  <div className="line-label" style={{ color: macro.color }}>
                    {macro.name}
                  </div>
                  <div className="line-value">{macro.value}g</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="meal-analysis">
        <h4>Meal Type Analysis</h4>
        <div className="meal-stats">
          {/* You would add meal type analysis here */}
          <div className="meal-stat">
            <div className="meal-icon">🍳</div>
            <div className="meal-info">
              <div className="meal-label">Breakfast</div>
              <div className="meal-count">-- meals</div>
            </div>
          </div>
          <div className="meal-stat">
            <div className="meal-icon">🍱</div>
            <div className="meal-info">
              <div className="meal-label">Lunch</div>
              <div className="meal-count">-- meals</div>
            </div>
          </div>
          <div className="meal-stat">
            <div className="meal-icon">🍽️</div>
            <div className="meal-info">
              <div className="meal-label">Dinner</div>
              <div className="meal-count">-- meals</div>
            </div>
          </div>
          <div className="meal-stat">
            <div className="meal-icon">🍎</div>
            <div className="meal-info">
              <div className="meal-label">Snacks</div>
              <div className="meal-count">-- meals</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderFitnessTab = () => (
    <div className="fitness-tab">
      <div className="fitness-stats">
        <div className="stat-row">
          <div className="stat-item">
            <h4>Exercise Summary</h4>
            <div className="exercise-stats">
              <div className="exercise-stat">
                <div className="exercise-label">Total Time</div>
                <div className="exercise-value">{Math.round(stats.totalExerciseTime)} min</div>
              </div>
              <div className="exercise-stat">
                <div className="exercise-label">Calories Burned</div>
                <div className="exercise-value">{stats.totalCaloriesBurned} cal</div>
              </div>
              <div className="exercise-stat">
                <div className="exercise-label">Total Distance</div>
                <div className="exercise-value">{stats.totalDistance} km</div>
              </div>
              <div className="exercise-stat">
                <div className="exercise-label">Avg Heart Rate</div>
                <div className="exercise-value">{stats.avgHeartRate} BPM</div>
              </div>
            </div>
          </div>
          
          <div className="stat-item">
            <h4>Activity Distribution</h4>
            <div className="activity-list">
              {activityChartData.slice(0, 5).map((item, index) => (
                <div key={index} className="activity-item">
                  <div className="activity-icon">{item.icon}</div>
                  <div className="activity-info">
                    <div className="activity-name">{item.activity}</div>
                    <div className="activity-duration">{item.duration} min</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="fitness-charts">
        <div className="chart-card">
          <h4>Weight Trend</h4>
          <div className="chart-container">
            {weightChartData.length > 0 ? (
              <div className="line-chart">
                {weightChartData.map((point, index) => (
                  <div key={index} className="data-point">
                    <div className="point-value">{point.weight}kg</div>
                    <div className="point-line"></div>
                    <div className="point-label">{point.date}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-data">No weight data available</div>
            )}
          </div>
        </div>
        
        <div className="chart-card">
          <h4>Sleep Pattern</h4>
          <div className="chart-container">
            {sleepChartData.length > 0 ? (
              <div className="bar-chart horizontal">
                {sleepChartData.map((day, index) => (
                  <div key={index} className="bar-row">
                    <div className="bar-label">{day.date}</div>
                    <div className="bar-track">
                      <div 
                        className="bar-fill sleep"
                        style={{ width: `${(day.hours / 10) * 100}%` }}
                      ></div>
                      <div className="bar-value">{day.hours}h</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-data">No sleep data available</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderHealthTab = () => (
    <div className="health-tab">
      <div className="health-metrics">
        <h4>Health Metrics Overview</h4>
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-icon">❤️</div>
            <div className="metric-content">
              <h5>Heart Health</h5>
              <div className="metric-value">{stats.avgHeartRate || '--'} BPM</div>
              <div className="metric-label">Avg Exercise Heart Rate</div>
            </div>
          </div>
          
          <div className="metric-card">
            <div className="metric-icon">⚖️</div>
            <div className="metric-content">
              <h5>Weight Management</h5>
              <div className="metric-value">{stats.avgWeight || '--'} kg</div>
              <div className="metric-label">Average Weight</div>
            </div>
          </div>
          
          <div className="metric-card">
            <div className="metric-icon">📊</div>
            <div className="metric-content">
              <h5>Body Composition</h5>
              <div className="metric-value">{stats.avgBMI || '--'}</div>
              <div className="metric-label">Average BMI</div>
            </div>
          </div>
          
          <div className="metric-card">
            <div className="metric-icon">😴</div>
            <div className="metric-content">
              <h5>Sleep Quality</h5>
              <div className="metric-value">{stats.avgSleep || '--'} hrs</div>
              <div className="metric-label">Average Sleep</div>
            </div>
          </div>
          
          <div className="metric-card">
            <div className="metric-icon">💧</div>
            <div className="metric-content">
              <h5>Hydration</h5>
              <div className="metric-value">{stats.avgWater || '--'} L</div>
              <div className="metric-label">Average Water Intake</div>
            </div>
          </div>
          
          <div className="metric-card">
            <div className="metric-icon">🔥</div>
            <div className="metric-content">
              <h5>Energy Balance</h5>
              <div className="metric-value">{stats.netCalories || 0}</div>
              <div className="metric-label">Net Calories</div>
            </div>
          </div>
        </div>
      </div>

      <div className="health-insights">
        <h4>Health Insights</h4>
        <div className="insights-list">
          <div className="insight-item positive">
            <div className="insight-icon">✅</div>
            <div className="insight-content">
              <h5>Good Progress</h5>
              <p>You've maintained consistent exercise habits this period.</p>
            </div>
          </div>
          
          <div className="insight-item warning">
            <div className="insight-icon">⚠️</div>
            <div className="insight-content">
              <h5>Watch Your Nutrition</h5>
              <p>Consider increasing your protein intake for better muscle recovery.</p>
            </div>
          </div>
          
          <div className="insight-item info">
            <div className="insight-icon">💡</div>
            <div className="insight-content">
              <h5>Sleep Improvement</h5>
              <p>Your sleep patterns show room for improvement. Try to maintain consistent bedtimes.</p>
            </div>
          </div>
        
        </div>
      </div>

      <div className="health-trends">
        <div className="trend-card">
          <h4>Weekly Progress</h4>
          <div className="progress-metrics">
            <div className="progress-item">
              <div className="progress-label">Fitness Consistency</div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${Math.min((stats.exercisesLogged / 14) * 100, 100)}%` }}
                ></div>
              </div>
              <div className="progress-value">{stats.exercisesLogged} of 14 sessions</div>
            </div>
            
            <div className="progress-item">
              <div className="progress-label">Nutrition Tracking</div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${Math.min((stats.mealsLogged / 21) * 100, 100)}%` }}
                ></div>
              </div>
              <div className="progress-value">{stats.mealsLogged} of 21 meals</div>
            </div>
            
            <div className="progress-item">
              <div className="progress-label">Sleep Goal</div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${Math.min((stats.avgSleep / 8) * 100, 100)}%` }}
                ></div>
              </div>
              <div className="progress-value">{stats.avgSleep} of 8 hours</div>
            </div>
            
            <div className="progress-item">
              <div className="progress-label">Hydration Goal</div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${Math.min((stats.avgWater / 3) * 100, 100)}%` }}
                ></div>
              </div>
              <div className="progress-value">{stats.avgWater} of 3 liters</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverviewTab();
      case 'nutrition':
        return renderNutritionTab();
      case 'fitness':
        return renderFitnessTab();
      case 'health':
        return renderHealthTab();
      default:
        return renderOverviewTab();
    }
  };

  const getTabIcon = (tabName) => {
    const icons = {
      overview: '📊',
      nutrition: '🍎',
      fitness: '💪',
      health: '❤️'
    };
    return icons[tabName] || '📊';
  };

  const getTabColor = (tabName) => {
    const colors = {
      overview: '#3B82F6',
      nutrition: '#10B981',
      fitness: '#F59E0B',
      health: '#EF4444'
    };
    return colors[tabName] || '#3B82F6';
  };

  if (isLoading) {
    return (
      <div className="reports-loading">
        <div className="loading-spinner"></div>
        <p>Loading your health report...</p>
      </div>
    );
  }

  return (
    <div className="reports-container">
      <div className="reports-header">
        <div className="header-content">
          <h1>Health Reports</h1>
          <p className="header-subtitle">
            Track your progress and gain insights into your health journey
          </p>
        </div>
        
        <div className="header-actions">
          <button 
            className="btn btn-secondary"
            onClick={handleExportReport}
            disabled={isLoading}
          >
            📥 Export Report
          </button>
          <button 
            className="btn btn-primary"
            onClick={handlePrintReport}
            disabled={isLoading}
          >
            🖨️ Print Report
          </button>
        </div>
      </div>

      <div className="reports-controls">
        <div className="date-range-selector">
          <div className="date-range-label">Date Range:</div>
          <div className="date-range-buttons">
            {['week', 'month', 'quarter', 'year'].map((range) => (
              <button
                key={range}
                className={`range-btn ${dateRange === range ? 'active' : ''}`}
                onClick={() => handleDateRangeChange(range)}
              >
                {range.charAt(0).toUpperCase() + range.slice(1)}
              </button>
            ))}
          </div>
          <div className="custom-dates">
            <div className="date-input-group">
              <label htmlFor="startDate">From:</label>
              <input
                type="date"
                id="startDate"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="date-input"
              />
            </div>
            <div className="date-input-group">
              <label htmlFor="endDate">To:</label>
              <input
                type="date"
                id="endDate"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="date-input"
              />
            </div>
          </div>
        </div>

        <div className="period-summary">
          <div className="period-item">
            <span className="period-label">Period:</span>
            <span className="period-value">
              {new Date(startDate).toLocaleDateString()} - {new Date(endDate).toLocaleDateString()}
            </span>
          </div>
          <div className="period-item">
            <span className="period-label">Duration:</span>
            <span className="period-value">
              {Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24))} days
            </span>
          </div>
        </div>
      </div>

      <div className="reports-tabs">
        <div className="tab-nav">
          {['overview', 'nutrition', 'fitness', 'health'].map((tab) => (
            <button
              key={tab}
              className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
              style={{
                borderBottomColor: activeTab === tab ? getTabColor(tab) : 'transparent'
              }}
            >
              <span className="tab-icon">{getTabIcon(tab)}</span>
              <span className="tab-label">
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </span>
            </button>
          ))}
        </div>

        <div className="tab-content">
          {renderTabContent()}
        </div>
      </div>

      <div className="reports-footer">
        <div className="data-summary">
          <div className="data-item">
            <span className="data-label">Total Data Points:</span>
            <span className="data-value">
              {foodLogs.length + exerciseLogs.length + healthMetrics.length}
            </span>
          </div>
          <div className="data-item">
            <span className="data-label">Report Generated:</span>
            <span className="data-value">
              {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </span>
          </div>
        </div>
        
        <div className="report-notes">
          <p className="note-text">
            <strong>Note:</strong> This report is based on your logged data. For accurate health 
            advice, please consult with a healthcare professional.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Reports;