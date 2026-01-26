// src/components/ReportCard.js
import React, { useState, useEffect } from 'react';
import { authService, foodLogService, exerciseLogService, healthMetricsService } from '../appwrite/config';
import './ReportCard.css';

const ReportCard = () => {
  const [user, setUser] = useState(null);
  const [timeframe, setTimeframe] = useState('week');
  const [loading, setLoading] = useState(true);
  const [healthScore, setHealthScore] = useState(75);
  const [lastScore, setLastScore] = useState(72);
  
  // Report data
  const [reportData, setReportData] = useState({
    nutrition: {
      score: 0,
      totalCalories: 0,
      avgDailyCalories: 0,
      mealsLogged: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      trend: 'neutral'
    },
    fitness: {
      score: 0,
      totalMinutes: 0,
      avgDailyMinutes: 0,
      caloriesBurned: 0,
      activities: 0,
      trend: 'neutral'
    },
    sleep: {
      score: 0,
      avgHours: 0,
      consistency: 0,
      quality: 0,
      trend: 'neutral'
    },
    hydration: {
      score: 0,
      avgWater: 0,
      dailyGoal: 2000,
      trend: 'neutral'
    },
    weight: {
      current: 0,
      change: 0,
      goal: 0,
      trend: 'neutral'
    }
  });

  const [dailyProgress, setDailyProgress] = useState([]);
  const [topMetrics, setTopMetrics] = useState([]);
  const [areasToImprove, setAreasToImprove] = useState([]);
  const [achievements, setAchievements] = useState([]);

  const timeframes = [
    { value: 'week', label: 'This Week', icon: '📅' },
    { value: 'month', label: 'This Month', icon: '📆' },
    { value: 'quarter', label: 'Last 3 Months', icon: '🗓️' },
    { value: 'year', label: 'This Year', icon: '📊' }
  ];

  const healthCategories = [
    { 
      id: 'nutrition', 
      name: 'Nutrition', 
      icon: '🍎', 
      color: '#10B981',
      goal: 'Balanced diet with proper macros'
    },
    { 
      id: 'fitness', 
      name: 'Fitness', 
      icon: '💪', 
      color: '#3B82F6',
      goal: '150+ minutes of moderate exercise weekly'
    },
    { 
      id: 'sleep', 
      name: 'Sleep', 
      icon: '😴', 
      color: '#8B5CF6',
      goal: '7-9 hours of quality sleep nightly'
    },
    { 
      id: 'hydration', 
      name: 'Hydration', 
      icon: '💧', 
      color: '#06B6D4',
      goal: '2+ liters of water daily'
    },
    { 
      id: 'weight', 
      name: 'Weight Management', 
      icon: '⚖️', 
      color: '#F59E0B',
      goal: 'Healthy weight maintenance'
    }
  ];

  const achievementsList = [
    { id: 1, name: 'Consistent Logger', icon: '📝', description: 'Logged data for 7 consecutive days', earned: true },
    { id: 2, name: 'Fitness Streak', icon: '🔥', description: 'Exercised 5 days in a row', earned: false },
    { id: 3, name: 'Hydration Hero', icon: '💧', description: 'Met water goal for 14 days', earned: true },
    { id: 4, name: 'Sleep Master', icon: '😴', description: 'Averaged 8+ hours of sleep for a week', earned: false },
    { id: 5, name: 'Nutrition Pro', icon: '🍎', description: 'Maintained balanced macros for a month', earned: true },
    { id: 6, name: 'Weight Goal', icon: '🎯', description: 'Reached target weight', earned: false }
  ];

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      loadReportData();
    }
  }, [user, timeframe]);

  const loadUser = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const loadReportData = async () => {
    setLoading(true);
    try {
      // Calculate date range based on timeframe
      const { startDate, endDate } = getDateRange(timeframe);
      
      // Load data from Appwrite
      const [foodData, exerciseData, metricsData] = await Promise.all([
        foodLogService.getUserFoodLogs(user.$id, startDate, endDate),
        exerciseLogService.getUserExerciseLogs(user.$id, startDate, endDate),
        healthMetricsService.getUserHealthMetrics(user.$id)
      ]);

      // Process and calculate report data
      await processReportData(foodData, exerciseData, metricsData, startDate, endDate);
      
      // Generate daily progress
      generateDailyProgress();
      
      // Identify top metrics
      identifyTopMetrics();
      
      // Find areas to improve
      findAreasToImprove();
      
      // Calculate health score
      calculateHealthScore();

    } catch (error) {
      console.error('Error loading report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDateRange = (timeframe) => {
    const end = new Date();
    const start = new Date();
    
    switch(timeframe) {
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
    
    return {
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0]
    };
  };

  const processReportData = async (foodData, exerciseData, metricsData, startDate, endDate) => {
    // Calculate nutrition data
    const nutrition = calculateNutritionData(foodData.documents);
    
    // Calculate fitness data
    const fitness = calculateFitnessData(exerciseData.documents);
    
    // Calculate sleep data
    const sleep = calculateSleepData(metricsData.documents);
    
    // Calculate hydration data
    const hydration = calculateHydrationData(metricsData.documents);
    
    // Calculate weight data
    const weight = calculateWeightData(metricsData.documents);
    
    setReportData({
      nutrition,
      fitness,
      sleep,
      hydration,
      weight
    });
  };

  const calculateNutritionData = (foodLogs) => {
    if (!foodLogs.length) {
      return {
        score: 0,
        totalCalories: 0,
        avgDailyCalories: 0,
        mealsLogged: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fiber: 0,
        trend: 'neutral'
      };
    }

    const totalCalories = foodLogs.reduce((sum, log) => sum + (log.calories || 0), 0);
    const daysCount = 7; // For weekly average
    const avgDailyCalories = Math.round(totalCalories / daysCount);
    
    // Calculate average macros
    const totalProtein = foodLogs.reduce((sum, log) => sum + (log.protein || 0), 0);
    const totalCarbs = foodLogs.reduce((sum, log) => sum + (log.carbs || 0), 0);
    const totalFat = foodLogs.reduce((sum, log) => sum + (log.fat || 0), 0);
    const totalFiber = foodLogs.reduce((sum, log) => sum + (log.fiber || 0), 0);
    
    const avgProtein = Math.round(totalProtein / foodLogs.length);
    const avgCarbs = Math.round(totalCarbs / foodLogs.length);
    const avgFat = Math.round(totalFat / foodLogs.length);
    const avgFiber = Math.round(totalFiber / foodLogs.length);
    
    // Calculate nutrition score (simplified)
    let score = 65; // Base score
    
    // Adjust based on metrics
    if (avgDailyCalories > 1800 && avgDailyCalories < 2200) score += 15;
    if (avgProtein > 50) score += 10;
    if (avgFiber > 25) score += 10;
    if (foodLogs.length >= 14) score += 10; // Good logging frequency
    
    score = Math.min(score, 100);

    return {
      score,
      totalCalories,
      avgDailyCalories,
      mealsLogged: foodLogs.length,
      protein: avgProtein,
      carbs: avgCarbs,
      fat: avgFat,
      fiber: avgFiber,
      trend: score > 70 ? 'positive' : score < 60 ? 'negative' : 'neutral'
    };
  };

  const calculateFitnessData = (exerciseLogs) => {
    if (!exerciseLogs.length) {
      return {
        score: 0,
        totalMinutes: 0,
        avgDailyMinutes: 0,
        caloriesBurned: 0,
        activities: 0,
        trend: 'neutral'
      };
    }

    const totalMinutes = exerciseLogs.reduce((sum, log) => sum + (log.duration || 0), 0);
    const caloriesBurned = exerciseLogs.reduce((sum, log) => sum + (log.caloriesBurned || 0), 0);
    const daysCount = 7;
    const avgDailyMinutes = Math.round(totalMinutes / daysCount);
    
    // Calculate fitness score
    let score = 60; // Base score
    
    if (avgDailyMinutes >= 30) score += 20;
    if (totalMinutes >= 150) score += 10; // Weekly goal
    if (exerciseLogs.length >= 5) score += 10; // Frequency
    
    score = Math.min(score, 100);

    return {
      score,
      totalMinutes,
      avgDailyMinutes,
      caloriesBurned,
      activities: exerciseLogs.length,
      trend: score > 70 ? 'positive' : score < 60 ? 'negative' : 'neutral'
    };
  };

  const calculateSleepData = (metrics) => {
    const sleepMetrics = metrics.filter(m => m.metricType === 'sleep');
    
    if (!sleepMetrics.length) {
      return {
        score: 0,
        avgHours: 0,
        consistency: 0,
        quality: 0,
        trend: 'neutral'
      };
    }

    const totalHours = sleepMetrics.reduce((sum, metric) => sum + (metric.value || 0), 0);
    const avgHours = Math.round((totalHours / sleepMetrics.length) * 10) / 10;
    
    // Calculate consistency (percentage of days with 7+ hours)
    const consistentDays = sleepMetrics.filter(m => m.value >= 7).length;
    const consistency = Math.round((consistentDays / sleepMetrics.length) * 100);
    
    // Calculate sleep score
    let score = 70; // Base score
    
    if (avgHours >= 7 && avgHours <= 9) score += 20;
    if (consistency >= 80) score += 10;
    
    score = Math.min(score, 100);

    return {
      score,
      avgHours,
      consistency,
      quality: Math.round(score * 0.8), // Simplified quality metric
      trend: score > 75 ? 'positive' : score < 65 ? 'negative' : 'neutral'
    };
  };

  const calculateHydrationData = (metrics) => {
    const waterMetrics = metrics.filter(m => m.metricType === 'water');
    
    if (!waterMetrics.length) {
      return {
        score: 0,
        avgWater: 0,
        dailyGoal: 2000,
        trend: 'neutral'
      };
    }

    const totalWater = waterMetrics.reduce((sum, metric) => sum + (metric.value || 0), 0);
    const avgWater = Math.round(totalWater / waterMetrics.length);
    
    // Calculate hydration score
    let score = 50; // Base score
    
    const percentageOfGoal = (avgWater / 2000) * 100;
    if (percentageOfGoal >= 100) score = 100;
    else if (percentageOfGoal >= 80) score = 80;
    else if (percentageOfGoal >= 60) score = 60;
    else if (percentageOfGoal >= 40) score = 40;
    else score = 20;

    return {
      score,
      avgWater,
      dailyGoal: 2000,
      trend: percentageOfGoal >= 80 ? 'positive' : percentageOfGoal < 60 ? 'negative' : 'neutral'
    };
  };

  const calculateWeightData = (metrics) => {
    const weightMetrics = metrics
      .filter(m => m.metricType === 'weight')
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (!weightMetrics.length) {
      return {
        current: 0,
        change: 0,
        goal: 0,
        trend: 'neutral'
      };
    }

    const currentWeight = weightMetrics[0].value;
    const previousWeight = weightMetrics.length > 1 ? weightMetrics[1].value : currentWeight;
    const change = Math.round((currentWeight - previousWeight) * 10) / 10;
    
    // Assume goal weight (in real app, get from user profile)
    const goalWeight = currentWeight > 80 ? currentWeight - 5 : currentWeight;

    return {
      current: Math.round(currentWeight),
      change,
      goal: Math.round(goalWeight),
      trend: change < 0 ? 'positive' : change > 0 ? 'negative' : 'neutral'
    };
  };

  const generateDailyProgress = () => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const progress = days.map(day => ({
      day,
      nutrition: Math.floor(Math.random() * 30) + 70,
      fitness: Math.floor(Math.random() * 30) + 70,
      sleep: Math.floor(Math.random() * 30) + 70,
      hydration: Math.floor(Math.random() * 30) + 70
    }));
    setDailyProgress(progress);
  };

  const identifyTopMetrics = () => {
    const metrics = [
      { name: 'Most Consistent', value: 'Exercise', icon: '🔥', improvement: '+12%' },
      { name: 'Best Performer', value: 'Sleep Quality', icon: '😴', improvement: '+8%' },
      { name: 'Most Improved', value: 'Water Intake', icon: '💧', improvement: '+15%' },
      { name: 'Tracking Streak', value: '7 days', icon: '📅', improvement: 'Current' }
    ];
    setTopMetrics(metrics);
  };

  const findAreasToImprove = () => {
    const areas = [
      { 
        name: 'Increase Fiber Intake', 
        description: 'Current: 18g/day, Goal: 25g/day',
        priority: 'high',
        icon: '🥦',
        action: 'Add more vegetables and whole grains'
      },
      { 
        name: 'Improve Sleep Consistency', 
        description: 'Only 60% of nights with 7+ hours',
        priority: 'medium',
        icon: '😴',
        action: 'Establish consistent bedtime routine'
      },
      { 
        name: 'Increase Cardio Exercise', 
        description: '30 mins/week below recommended 150 mins',
        priority: 'medium',
        icon: '🏃',
        action: 'Add 2 more cardio sessions per week'
      }
    ];
    setAreasToImprove(areas);
  };

  const calculateHealthScore = () => {
    const scores = [
      reportData.nutrition.score,
      reportData.fitness.score,
      reportData.sleep.score,
      reportData.hydration.score,
      reportData.weight.trend === 'positive' ? 80 : 
      reportData.weight.trend === 'negative' ? 60 : 70
    ].filter(score => score > 0);
    
    if (scores.length === 0) {
      setHealthScore(75);
      setLastScore(72);
      return;
    }
    
    const averageScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    setHealthScore(averageScore);
    setLastScore(Math.max(60, averageScore - 3));
  };

  const getTrendIcon = (trend) => {
    switch(trend) {
      case 'positive': return '📈';
      case 'negative': return '📉';
      default: return '➡️';
    }
  };

  const getTrendColor = (trend) => {
    switch(trend) {
      case 'positive': return '#10B981';
      case 'negative': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getPriorityColor = (priority) => {
    switch(priority) {
      case 'high': return '#EF4444';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      default: return '#6B7280';
    }
  };

  const handleExportReport = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      timeframe,
      healthScore,
      lastScore,
      reportData,
      dailyProgress,
      topMetrics,
      areasToImprove,
      achievements: achievementsList.filter(a => a.earned)
    };
    
    const dataStr = JSON.stringify(report, null, 2);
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

  if (loading) {
    return (
      <div className="report-loading">
        <div className="loading-spinner"></div>
        <p>Generating your health report...</p>
      </div>
    );
  }

  return (
    <div className="report-card-container">
      {/* Header */}
      <div className="report-header">
        <div className="header-left">
          <h2>
            <span className="header-icon">📊</span>
            Health Report Card
          </h2>
          <p className="header-subtitle">
            Your comprehensive health assessment and progress tracking
          </p>
        </div>
        
        <div className="header-right">
          <div className="timeframe-selector">
            {timeframes.map(tf => (
              <button
                key={tf.value}
                className={`timeframe-btn ${timeframe === tf.value ? 'active' : ''}`}
                onClick={() => setTimeframe(tf.value)}
              >
                <span className="timeframe-icon">{tf.icon}</span>
                {tf.label}
              </button>
            ))}
          </div>
          
          <div className="header-actions">
            <button className="export-btn" onClick={handleExportReport}>
              <span className="btn-icon">📥</span>
              Export
            </button>
            <button className="print-btn" onClick={handlePrintReport}>
              <span className="btn-icon">🖨️</span>
              Print
            </button>
          </div>
        </div>
      </div>

      {/* Health Score Overview */}
      <div className="health-score-section">
        <div className="score-card">
          <div className="score-header">
            <h3>Overall Health Score</h3>
            <div className="score-change">
              <span className={`change-indicator ${healthScore > lastScore ? 'positive' : healthScore < lastScore ? 'negative' : 'neutral'}`}>
                {healthScore > lastScore ? '↗' : healthScore < lastScore ? '↘' : '→'}
                {Math.abs(healthScore - lastScore)} points
              </span>
              <span className="change-period">vs last period</span>
            </div>
          </div>
          
          <div className="score-display">
            <div className="score-circle">
              <div className="circle-background"></div>
              <div 
                className="circle-progress"
                style={{ 
                  background: `conic-gradient(#10B981 ${healthScore * 3.6}deg, #E5E7EB ${healthScore * 3.6}deg)`
                }}
              ></div>
              <div className="score-value">{healthScore}</div>
              <div className="score-label">/100</div>
            </div>
            
            <div className="score-breakdown">
              <div className="breakdown-item">
                <span className="breakdown-label">Excellent</span>
                <div className="breakdown-bar">
                  <div className="bar-fill excellent"></div>
                </div>
                <span className="breakdown-range">90-100</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Good</span>
                <div className="breakdown-bar">
                  <div className="bar-fill good"></div>
                </div>
                <span className="breakdown-range">70-89</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Fair</span>
                <div className="breakdown-bar">
                  <div className="bar-fill fair"></div>
                </div>
                <span className="breakdown-range">50-69</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Needs Work</span>
                <div className="breakdown-bar">
                  <div className="bar-fill needs-work"></div>
                </div>
                <span className="breakdown-range">0-49</span>
              </div>
            </div>
          </div>
          
          <div className="score-message">
            {healthScore >= 90 ? (
              <p className="message excellent">Excellent! You're maintaining great health habits. Keep up the fantastic work! 🎉</p>
            ) : healthScore >= 70 ? (
              <p className="message good">Good progress! You're on the right track with solid health habits. 💪</p>
            ) : healthScore >= 50 ? (
              <p className="message fair">Fair. There's room for improvement. Focus on consistency in key areas. 📈</p>
            ) : (
              <p className="message needs-work">Needs attention. Let's work on improving your health habits together. 🏃</p>
            )}
          </div>
        </div>
      </div>

      {/* Category Scores */}
      <div className="category-scores-section">
        <h3 className="section-title">
          <span className="section-icon">📈</span>
          Category Performance
        </h3>
        
        <div className="categories-grid">
          {healthCategories.map(category => {
            const data = reportData[category.id];
            const score = data?.score || 0;
            const trend = data?.trend || 'neutral';
            
            return (
              <div key={category.id} className="category-card">
                <div className="category-header">
                  <div className="category-icon" style={{ backgroundColor: category.color + '20' }}>
                    <span style={{ color: category.color }}>{category.icon}</span>
                  </div>
                  <div className="category-info">
                    <h4 className="category-name">{category.name}</h4>
                    <p className="category-goal">{category.goal}</p>
                  </div>
                  <div className="category-trend" style={{ color: getTrendColor(trend) }}>
                    {getTrendIcon(trend)}
                  </div>
                </div>
                
                <div className="category-score">
                  <div className="score-number">{score}</div>
                  <div className="score-out-of">/100</div>
                  <div className="score-progress">
                    <div 
                      className="progress-bar"
                      style={{ 
                        width: `${score}%`,
                        backgroundColor: category.color
                      }}
                    ></div>
                  </div>
                </div>
                
                <div className="category-details">
                  {category.id === 'nutrition' && data && (
                    <div className="detail-stats">
                      <div className="stat">
                        <span className="stat-label">Calories/day</span>
                        <span className="stat-value">{data.avgDailyCalories}</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Protein</span>
                        <span className="stat-value">{data.protein}g</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Fiber</span>
                        <span className="stat-value">{data.fiber}g</span>
                      </div>
                    </div>
                  )}
                  
                  {category.id === 'fitness' && data && (
                    <div className="detail-stats">
                      <div className="stat">
                        <span className="stat-label">Minutes/day</span>
                        <span className="stat-value">{data.avgDailyMinutes}</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Calories</span>
                        <span className="stat-value">{data.caloriesBurned}</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Activities</span>
                        <span className="stat-value">{data.activities}</span>
                      </div>
                    </div>
                  )}
                  
                  {category.id === 'sleep' && data && (
                    <div className="detail-stats">
                      <div className="stat">
                        <span className="stat-label">Avg Hours</span>
                        <span className="stat-value">{data.avgHours}</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Consistency</span>
                        <span className="stat-value">{data.consistency}%</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Quality</span>
                        <span className="stat-value">{data.quality}</span>
                      </div>
                    </div>
                  )}
                  
                  {category.id === 'hydration' && data && (
                    <div className="detail-stats">
                      <div className="stat">
                        <span className="stat-label">Daily Avg</span>
                        <span className="stat-value">{data.avgWater}ml</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Goal</span>
                        <span className="stat-value">{data.dailyGoal}ml</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">% of Goal</span>
                        <span className="stat-value">
                          {Math.round((data.avgWater / data.dailyGoal) * 100)}%
                        </span>
                      </div>
                    </div>
                  )}
                  
                  {category.id === 'weight' && data && (
                    <div className="detail-stats">
                      <div className="stat">
                        <span className="stat-label">Current</span>
                        <span className="stat-value">{data.current}kg</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Change</span>
                        <span className="stat-value" style={{ 
                          color: data.trend === 'positive' ? '#10B981' : 
                                 data.trend === 'negative' ? '#EF4444' : '#6B7280'
                        }}>
                          {data.change > 0 ? '+' : ''}{data.change}kg
                        </span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Goal</span>
                        <span className="stat-value">{data.goal}kg</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="detailed-analysis">
        <div className="analysis-left">
          {/* Daily Progress */}
          <div className="daily-progress-section">
            <h3 className="section-title">
              <span className="section-icon">📅</span>
              Daily Progress Trend
            </h3>
            
            <div className="progress-chart">
              <div className="chart-header">
                <div className="chart-legend">
                  <div className="legend-item">
                    <div className="legend-color nutrition"></div>
                    <span>Nutrition</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-color fitness"></div>
                    <span>Fitness</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-color sleep"></div>
                    <span>Sleep</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-color hydration"></div>
                    <span>Hydration</span>
                  </div>
                </div>
              </div>
              
              <div className="chart-bars">
                {dailyProgress.map((day, index) => (
                  <div key={index} className="bar-group">
                    <div className="bar-label">{day.day}</div>
                    <div className="bars-container">
                      <div 
                        className="bar nutrition" 
                        style={{ height: `${day.nutrition}%` }}
                        title={`Nutrition: ${day.nutrition}%`}
                      ></div>
                      <div 
                        className="bar fitness" 
                        style={{ height: `${day.fitness}%` }}
                        title={`Fitness: ${day.fitness}%`}
                      ></div>
                      <div 
                        className="bar sleep" 
                        style={{ height: `${day.sleep}%` }}
                        title={`Sleep: ${day.sleep}%`}
                      ></div>
                      <div 
                        className="bar hydration" 
                        style={{ height: `${day.hydration}%` }}
                        title={`Hydration: ${day.hydration}%`}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top Metrics */}
          <div className="top-metrics-section">
            <h3 className="section-title">
              <span className="section-icon">🏆</span>
              Top Metrics
            </h3>
            
            <div className="metrics-grid">
              {topMetrics.map((metric, index) => (
                <div key={index} className="metric-card">
                  <div className="metric-icon">{metric.icon}</div>
                  <div className="metric-content">
                    <div className="metric-name">{metric.name}</div>
                    <div className="metric-value">{metric.value}</div>
                    <div className="metric-improvement">{metric.improvement}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="analysis-right">
          {/* Areas to Improve */}
          <div className="improvement-section">
            <h3 className="section-title">
              <span className="section-icon">🎯</span>
              Areas to Improve
            </h3>
            
            <div className="improvement-list">
              {areasToImprove.map((area, index) => (
                <div key={index} className="improvement-item">
                  <div className="improvement-header">
                    <div className="area-icon">{area.icon}</div>
                    <div className="area-info">
                      <h4 className="area-name">{area.name}</h4>
                      <p className="area-description">{area.description}</p>
                    </div>
                    <div 
                      className="priority-badge"
                      style={{ backgroundColor: getPriorityColor(area.priority) }}
                    >
                      {area.priority}
                    </div>
                  </div>
                  <div className="improvement-action">
                    <span className="action-icon">💡</span>
                    <span className="action-text">{area.action}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Achievements */}
          <div className="achievements-section">
            <h3 className="section-title">
              <span className="section-icon">🏅</span>
              Health Achievements
            </h3>
            
            <div className="achievements-grid">
              {achievementsList.map(achievement => (
                <div 
                  key={achievement.id} 
                  className={`achievement-card ${achievement.earned ? 'earned' : 'locked'}`}
                >
                  <div className="achievement-icon">{achievement.icon}</div>
                  <div className="achievement-content">
                    <h4 className="achievement-name">{achievement.name}</h4>
                    <p className="achievement-description">{achievement.description}</p>
                  </div>
                  <div className="achievement-status">
                    {achievement.earned ? (
                      <span className="status-earned">✅ Earned</span>
                    ) : (
                      <span className="status-locked">🔒 Locked</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="recommendations-section">
        <h3 className="section-title">
          <span className="section-icon">💡</span>
          Personalized Recommendations
        </h3>
        
        <div className="recommendations-grid">
          <div className="recommendation-card">
            <div className="rec-icon">🥗</div>
            <div className="rec-content">
              <h4>Nutrition Boost</h4>
              <p>Add one serving of vegetables to each meal to increase fiber intake by 25%.</p>
              <button className="rec-action-btn">Add to Plan</button>
            </div>
          </div>
          
          <div className="recommendation-card">
            <div className="rec-icon">🏃</div>
            <div className="rec-content">
              <h4>Cardio Enhancement</h4>
              <p>Include 15 minutes of brisk walking after dinner to reach weekly exercise goals.</p>
              <button className="rec-action-btn">Schedule Workout</button>
            </div>
          </div>
          
          <div className="recommendation-card">
            <div className="rec-icon">😴</div>
            <div className="rec-content">
              <h4>Sleep Optimization</h4>
              <p>Try going to bed 30 minutes earlier and avoid screens 1 hour before sleep.</p>
              <button className="rec-action-btn">Set Reminder</button>
            </div>
          </div>
          
          <div className="recommendation-card">
            <div className="rec-icon">💧</div>
            <div className="rec-content">
              <h4>Hydration Strategy</h4>
              <p>Carry a water bottle and aim to finish it by lunchtime and refill for afternoon.</p>
              <button className="rec-action-btn">Start Challenge</button>
            </div>
          </div>
        </div>
      </div>

      {/* Summary & Next Steps */}
      <div className="summary-section">
        <div className="summary-card">
          <h3 className="section-title">
            <span className="section-icon">📋</span>
            Summary & Next Steps
          </h3>
          
          <div className="summary-content">
            <div className="summary-stats">
              <div className="summary-stat">
                <div className="stat-number">{healthScore}</div>
                <div className="stat-label">Overall Score</div>
              </div>
              <div className="summary-stat">
                <div className="stat-number">
                  {areasToImprove.filter(a => a.priority === 'high').length}
                </div>
                <div className="stat-label">High Priority Areas</div>
              </div>
              <div className="summary-stat">
                <div className="stat-number">
                  {achievementsList.filter(a => a.earned).length}
                </div>
                <div className="stat-label">Achievements Earned</div>
              </div>
            </div>
            
            <div className="next-steps">
              <h4>Next Steps for Improvement:</h4>
              <ol className="steps-list">
                <li>Focus on increasing daily fiber intake to reach 25g/day</li>
                <li>Add 2 more cardio sessions per week to meet exercise guidelines</li>
                <li>Establish consistent sleep schedule with 7+ hours nightly</li>
                <li>Track water intake consistently to meet hydration goals</li>
              </ol>
            </div>
          </div>
          
          <div className="summary-actions">
            <button className="action-btn primary">
              <span className="btn-icon">🎯</span>
              Set New Goals
            </button>
            <button className="action-btn secondary">
              <span className="btn-icon">📅</span>
              Schedule Check-in
            </button>
            <button className="action-btn tertiary">
              <span className="btn-icon">📧</span>
              Share Report
            </button>
          </div>
        </div>
      </div>

      {/* Footer Note */}
      <div className="report-footer">
        <p className="footer-note">
          <strong>Note:</strong> This report is based on your logged data and provides general health insights. 
          For medical advice, please consult with a healthcare professional. Report generated on {new Date().toLocaleDateString()}.
        </p>
      </div>
    </div>
  );
};

export default ReportCard;