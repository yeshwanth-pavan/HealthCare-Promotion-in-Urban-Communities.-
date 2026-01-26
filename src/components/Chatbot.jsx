// src/components/Chatbot.js
import React, { useState, useEffect, useRef } from 'react';
import './Chatbot.css';

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Hello! I'm your Health Assistant. How can I help you today?",
      sender: 'bot',
      timestamp: new Date(),
      type: 'welcome'
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [suggestions, setSuggestions] = useState([
    "What should I eat for breakfast?",
    "How many calories should I consume?",
    "Suggest a 30-minute workout",
    "How to improve sleep quality?",
    "What are healthy snacks?"
  ]);
  const messagesEndRef = useRef(null);

  // Predefined responses based on keywords
  const botResponses = {
    greeting: [
      "Hello! How can I assist with your health journey today? 🌱",
      "Hi there! Ready to make healthy choices today? 💪",
      "Welcome back! What health question can I help you with? 🏃‍♀️"
    ],
    food: [
      "For a balanced diet, include proteins, carbs, and healthy fats. Aim for colorful vegetables! 🥗",
      "Stay hydrated and eat smaller, frequent meals throughout the day. 🍎",
      "Consider adding more fiber to your diet through fruits, vegetables, and whole grains. 🥦"
    ],
    exercise: [
      "30 minutes of moderate exercise daily can significantly improve your health! 🏋️‍♂️",
      "Mix cardio, strength training, and flexibility exercises for best results. 🧘‍♀️",
      "Remember to warm up before and cool down after workouts. 🏃"
    ],
    sleep: [
      "Adults need 7-9 hours of sleep. Create a relaxing bedtime routine. 😴",
      "Avoid screens 1 hour before bed for better sleep quality. 📵",
      "Keep your bedroom dark, cool, and quiet for optimal sleep. 🌙"
    ],
    calorie: [
      "Calorie needs vary by age, gender, and activity level. Averages: Women 2000, Men 2500. 📊",
      "Track your calories using our food logging feature for accuracy. 🍽️",
      "Focus on nutrient-dense foods rather than just calorie counting. 🥑"
    ],
    weight: [
      "Healthy weight loss is 1-2 pounds per week through diet and exercise. ⚖️",
      "Build muscle through strength training to boost metabolism. 💪",
      "Consult a doctor before starting any weight loss program. 🩺"
    ],
    water: [
      "Drink at least 8 glasses (2 liters) of water daily. More if you exercise! 💧",
      "Carry a water bottle and sip throughout the day. 🚰",
      "Your urine color should be pale yellow - a good hydration indicator. 🎨"
    ],
    default: [
      "I'm here to help with nutrition, exercise, sleep, and general health questions. What would you like to know? 🤔",
      "Can you rephrase that? I'm trained to help with health and wellness topics. 💭",
      "Try asking about nutrition, workouts, sleep, or general health tips! 🌟"
    ]
  };

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Analyze user message and generate appropriate response
  const getBotResponse = (userMessage) => {
    const message = userMessage.toLowerCase();
    
    if (message.includes('hello') || message.includes('hi') || message.includes('hey')) {
      return botResponses.greeting[Math.floor(Math.random() * botResponses.greeting.length)];
    } else if (message.includes('eat') || message.includes('food') || message.includes('diet') || message.includes('meal')) {
      return botResponses.food[Math.floor(Math.random() * botResponses.food.length)];
    } else if (message.includes('exercise') || message.includes('workout') || message.includes('gym') || message.includes('run')) {
      return botResponses.exercise[Math.floor(Math.random() * botResponses.exercise.length)];
    } else if (message.includes('sleep') || message.includes('bed') || message.includes('tired')) {
      return botResponses.sleep[Math.floor(Math.random() * botResponses.sleep.length)];
    } else if (message.includes('calorie') || message.includes('calories')) {
      return botResponses.calorie[Math.floor(Math.random() * botResponses.calorie.length)];
    } else if (message.includes('weight') || message.includes('lose') || message.includes('gain')) {
      return botResponses.weight[Math.floor(Math.random() * botResponses.weight.length)];
    } else if (message.includes('water') || message.includes('hydrate') || message.includes('drink')) {
      return botResponses.water[Math.floor(Math.random() * botResponses.water.length)];
    } else {
      return botResponses.default[Math.floor(Math.random() * botResponses.default.length)];
    }
  };

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    // Add user message
    const userMessage = {
      id: messages.length + 1,
      text: inputValue,
      sender: 'user',
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Simulate bot typing delay
    setTimeout(() => {
      const botResponse = getBotResponse(inputValue);
      const botMessage = {
        id: messages.length + 2,
        text: botResponse,
        sender: 'bot',
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, botMessage]);
      setIsTyping(false);
    }, 1500);
  };

  const handleSuggestionClick = (suggestion) => {
    setInputValue(suggestion);
  };

  const handleQuickAction = (action) => {
    let message = '';
    switch(action) {
      case 'logFood':
        message = "How do I log my food?";
        break;
      case 'trackExercise':
        message = "How to track exercise?";
        break;
      case 'bookAppointment':
        message = "How to book a doctor appointment?";
        break;
      case 'viewReports':
        message = "How to view my health reports?";
        break;
      default:
        message = "Help me with health tips";
    }
    setInputValue(message);
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <>
      {/* Chatbot Toggle Button */}
      <button 
        className={`chatbot-toggle ${isOpen ? 'active' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="chatbot-icon">🤖</span>
        <span className="notification-dot"></span>
      </button>

      {/* Chatbot Container */}
      <div className={`chatbot-container ${isOpen ? 'open' : ''}`}>
        {/* Chat Header */}
        <div className="chatbot-header">
          <div className="header-left">
            <div className="avatar">
              <span className="avatar-icon">🏥</span>
            </div>
            <div className="header-info">
              <h3>Health Assistant</h3>
              <p className="status">
                <span className="status-dot online"></span>
                Online • Available 24/7
              </p>
            </div>
          </div>
          <div className="header-right">
            <button 
              className="minimize-btn"
              onClick={() => setIsOpen(false)}
            >
              −
            </button>
          </div>
        </div>

        {/* Quick Actions Bar */}
        <div className="quick-actions-bar">
          <button 
            className="quick-action-btn"
            onClick={() => handleQuickAction('logFood')}
          >
            🍎 Log Food
          </button>
          <button 
            className="quick-action-btn"
            onClick={() => handleQuickAction('trackExercise')}
          >
            🏃 Track Exercise
          </button>
          <button 
            className="quick-action-btn"
            onClick={() => handleQuickAction('bookAppointment')}
          >
            🏥 Book Appointment
          </button>
          <button 
            className="quick-action-btn"
            onClick={() => handleQuickAction('viewReports')}
          >
            📊 View Reports
          </button>
        </div>

        {/* Chat Messages Area */}
        <div className="chat-messages">
          {messages.map((message) => (
            <div 
              key={message.id} 
              className={`message-wrapper ${message.sender}`}
            >
              {message.sender === 'bot' && (
                <div className="message-avatar">
                  <span>🏥</span>
                </div>
              )}
              
              <div className={`message ${message.sender}`}>
                <div className="message-text">{message.text}</div>
                <div className="message-time">
                  {formatTime(message.timestamp)}
                </div>
              </div>

              {message.sender === 'user' && (
                <div className="message-avatar user">
                  <span>👤</span>
                </div>
              )}
            </div>
          ))}
          
          {/* Typing Indicator */}
          {isTyping && (
            <div className="typing-indicator">
              <div className="message-avatar">
                <span>🏥</span>
              </div>
              <div className="typing-bubble">
                <div className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestions */}
        <div className="suggestions-section">
          <p className="suggestions-label">Quick questions you can ask:</p>
          <div className="suggestions-grid">
            {suggestions.map((suggestion, index) => (
              <button
                key={index}
                className="suggestion-chip"
                onClick={() => handleSuggestionClick(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        {/* Input Area */}
        <div className="chat-input-area">
          <div className="input-wrapper">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask about nutrition, exercise, sleep, or health..."
              className="chat-input"
            />
            <button 
              className="send-btn"
              onClick={handleSendMessage}
              disabled={!inputValue.trim()}
            >
              <span className="send-icon">➤</span>
            </button>
          </div>
          <div className="input-hints">
            <span className="hint">Press Enter to send</span>
            <span className="hint">•</span>
            <span className="hint">Try asking about health goals</span>
          </div>
        </div>

        {/* Chatbot Footer */}
        <div className="chatbot-footer">
          <p className="disclaimer">
            💡 This is an AI assistant. For medical emergencies, contact professionals.
          </p>
        </div>
      </div>
    </>
  );
};

export default Chatbot;