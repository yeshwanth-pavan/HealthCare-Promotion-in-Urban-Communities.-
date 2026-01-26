import React, { useState, useEffect } from 'react';
import { appointmentService } from '../services/appointmentService';
import { authService } from '../services/authService';
import './Appointments.css';



const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [filteredAppointments, setFilteredAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [formData, setFormData] = useState({
    doctorName: '',
    appointmentType: '',
    date: '',
    time: '',
    location: '',
    notes: '',
    reminder: true,
    reminderTime: '30',
    status: 'scheduled'
  });

  const [errors, setErrors] = useState({});

  // Filters
  const filters = [
    { id: 'all', label: 'All Appointments', icon: '📅' },
    { id: 'upcoming', label: 'Upcoming', icon: '⏳' },
    { id: 'today', label: 'Today', icon: '📌' },
    { id: 'tomorrow', label: 'Tomorrow', icon: '📆' },
    { id: 'past', label: 'Past', icon: '📋' },
    { id: 'cancelled', label: 'Cancelled', icon: '❌' },
    { id: 'completed', label: 'Completed', icon: '✅' }
  ];

  // Appointment types
  const appointmentTypes = [
    'General Check-up',
    'Dental',
    'Eye Exam',
    'Cardiology',
    'Dermatology',
    'Orthopedics',
    'Pediatrics',
    'Gynecology',
    'Neurology',
    'Psychiatry',
    'Physical Therapy',
    'Blood Test',
    'Vaccination',
    'Follow-up',
    'Consultation',
    'Surgery',
    'Emergency',
    'X-Ray',
    'MRI Scan',
    'Ultrasound',
    'Other'
  ];

  // Reminder times
  const reminderTimes = [
    { value: '15', label: '15 minutes before' },
    { value: '30', label: '30 minutes before' },
    { value: '60', label: '1 hour before' },
    { value: '120', label: '2 hours before' },
    { value: '240', label: '4 hours before' },
    { value: '1440', label: '1 day before' },
    { value: '2880', label: '2 days before' },
    { value: '10080', label: '1 week before' }
  ];

  // Status options
  const statusOptions = [
    { value: 'scheduled', label: 'Scheduled', color: '#3B82F6', icon: '📅' },
    { value: 'confirmed', label: 'Confirmed', color: '#10B981', icon: '✅' },
    { value: 'completed', label: 'Completed', color: '#8B5CF6', icon: '🎯' },
    { value: 'cancelled', label: 'Cancelled', color: '#EF4444', icon: '❌' },
    { value: 'rescheduled', label: 'Rescheduled', color: '#F59E0B', icon: '🔄' },
    { value: 'pending', label: 'Pending', color: '#6B7280', icon: '⏳' },
    { value: 'no-show', label: 'No Show', color: '#DC2626', icon: '😞' }
  ];

  // Initialize
  useEffect(() => {
    loadUserAndAppointments();
  }, []);

  useEffect(() => {
    filterAppointments();
  }, [appointments, activeFilter, searchQuery]);

  const loadUserAndAppointments = async () => {
    setIsLoading(true);
    
    try {
      // Get current user
      const currentUser = await authService.getCurrentUser();
      
      if (!currentUser) {
        // Handle not logged in
        console.log('User not logged in');
        // Optionally redirect to login
        // navigate('/login');
        return;
      }
      
      setUser(currentUser);
      
      // Now load appointments with the user ID
      await loadAppointments(currentUser.$id);
      
    } catch (error) {
      console.error('Error loading user:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // For login (if needed)
  const handleLogin = async (email, password) => {
    const result = await authService.login(email, password);
    
    if (result.success) {
      // Login successful, reload appointments
      await loadUserAndAppointments();
    } else {
      // Show error message
      setError(result.error);
    }
  };
  
  // For logout
  const handleLogout = async () => {
    const result = await authService.logout();
    
    if (result.success) {
      // Clear user state
      setUser(null);
      setAppointments([]);
      // Optionally redirect to login
      // navigate('/login');
    }
  };

  // const loadUserAndAppointments = async () => {
  //   setIsLoading(true);
  //   setError('');
  //   setSuccess('');
    
  //   try {
  //     console.log('📱 Loading user...');
  //     const currentUser = await authService.getCurrentUser();
      
  //     if (!currentUser) {
  //       setError('Please log in to view appointments');
  //       setIsLoading(false);
  //       return;
  //     }
      
  //     console.log('✅ User found:', currentUser.$id);
  //     setUser(currentUser);
  //     await loadAppointments(currentUser.$id);
      
  //   } catch (error) {
  //     console.error('❌ Error loading data:', error);
  //     setError('Failed to load appointments. Please refresh the page.');
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };

  const loadAppointments = async (userId) => {
    try {
      console.log('🔍 Loading appointments...');
      const response = await appointmentService.getUserAppointments(userId, true);
      
      if (response.success) {
        console.log(`✅ Loaded ${response.documents.length} appointments`);
        
        // Sort appointments by date (newest first)
        const sortedAppointments = response.documents.sort((a, b) => 
          new Date(b.date) - new Date(a.date)
        );
        
        setAppointments(sortedAppointments);
        setSuccess(`Loaded ${sortedAppointments.length} appointments`);
        
        // Auto-hide success message after 3 seconds
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(response.error || 'Failed to load appointments');
        setAppointments([]);
      }
    } catch (error) {
      console.error('❌ Error in loadAppointments:', error);
      setError('Error loading appointments. Please try again.');
      setAppointments([]);
    }
  };

  const filterAppointments = () => {
    if (!appointments || appointments.length === 0) {
      setFilteredAppointments([]);
      return;
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    let filtered = [...appointments];
    
    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(apt => 
        apt.doctorName?.toLowerCase().includes(query) ||
        apt.appointmentType?.toLowerCase().includes(query) ||
        apt.location?.toLowerCase().includes(query) ||
        apt.notes?.toLowerCase().includes(query)
      );
    }
    
    // Apply status/time filter
    switch (activeFilter) {
      case 'upcoming':
        filtered = filtered.filter(apt => 
          new Date(apt.date) > now && 
          !['cancelled', 'completed', 'no-show'].includes(apt.status)
        );
        break;
        
      case 'today':
        filtered = filtered.filter(apt => {
          const aptDate = new Date(apt.date);
          return aptDate.toDateString() === today.toDateString();
        });
        break;
        
      case 'tomorrow':
        filtered = filtered.filter(apt => {
          const aptDate = new Date(apt.date);
          return aptDate.toDateString() === tomorrow.toDateString();
        });
        break;
        
      case 'past':
        filtered = filtered.filter(apt => new Date(apt.date) < now);
        break;
        
      case 'cancelled':
        filtered = filtered.filter(apt => apt.status === 'cancelled');
        break;
        
      case 'completed':
        filtered = filtered.filter(apt => apt.status === 'completed');
        break;
        
      default:
        // Show all
        break;
    }
    
    // Sort filtered appointments
    filtered.sort((a, b) => new Date(a.date) - new Date(b.date));
    setFilteredAppointments(filtered);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.doctorName.trim()) {
      newErrors.doctorName = 'Doctor name is required';
    }
    
    if (!formData.appointmentType) {
      newErrors.appointmentType = 'Appointment type is required';
    }
    
    if (!formData.date) {
      newErrors.date = 'Date is required';
    } else if (new Date(formData.date) < new Date().setHours(0, 0, 0, 0)) {
      if (!isEditing) {
        newErrors.date = 'Appointment date cannot be in the past';
      }
    }
    
    if (!formData.time) {
      newErrors.time = 'Time is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (!validateForm()) {
      return;
    }
    
    if (!user) {
      setError('User not found. Please log in again.');
      return;
    }
    
    setIsLoading(true);
    
    try {
      // Combine date and time
      const appointmentDateTime = new Date(`${formData.date}T${formData.time}`);
      
      const appointmentData = {
        doctorName: formData.doctorName,
        appointmentType: formData.appointmentType,
        date: appointmentDateTime.toISOString(),
        location: formData.location,
        notes: formData.notes,
        reminder: formData.reminder,
        reminderTime: formData.reminderTime,
        status: formData.status
      };
      
      console.log('💾 Saving appointment:', appointmentData);
      
      let result;
      if (isEditing && editingId) {
        // Update existing appointment
        result = await appointmentService.updateAppointment(editingId, appointmentData);
        if (result.success) {
          setSuccess(result.message || 'Appointment updated successfully!');
        } else {
          throw new Error(result.error || 'Update failed');
        }
      } else {
        // Create new appointment
        result = await appointmentService.createAppointment(user.$id, appointmentData);
        if (result.success) {
          setSuccess(result.message || 'Appointment scheduled successfully!');
        } else {
          throw new Error(result.error || 'Creation failed');
        }
      }
      
      // Reset form and reload appointments
      resetForm();
      await loadAppointments(user.$id);
      
    } catch (error) {
      console.error('❌ Error saving appointment:', error);
      setError(`Failed to save appointment: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (appointment) => {
    if (!appointment) return;
    
    try {
      const appointmentDate = new Date(appointment.date);
      const dateStr = appointmentDate.toISOString().split('T')[0];
      const timeStr = appointmentDate.toTimeString().slice(0, 5);
      
      setFormData({
        doctorName: appointment.doctorName || '',
        appointmentType: appointment.appointmentType || '',
        date: dateStr,
        time: timeStr,
        location: appointment.location || '',
        notes: appointment.notes || '',
        reminder: appointment.reminder !== undefined ? appointment.reminder : true,
        reminderTime: appointment.reminderTime || '30',
        status: appointment.status || 'scheduled'
      });
      
      setIsEditing(true);
      setEditingId(appointment.$id);
      setShowForm(true);
      setError('');
      setSuccess('');
      
    } catch (error) {
      console.error('Error preparing edit form:', error);
      setError('Failed to load appointment for editing');
    }
  };

  const handleDelete = async (appointmentId) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) {
      return;
    }
    
    setError('');
    setSuccess('');
    
    try {
      const result = await appointmentService.deleteAppointment(appointmentId);
      
      if (result.success) {
        setSuccess(result.message || 'Appointment deleted successfully!');
        await loadAppointments(user.$id);
      } else {
        setError(result.error || 'Failed to delete appointment');
      }
    } catch (error) {
      console.error('❌ Error deleting appointment:', error);
      setError('Failed to delete appointment. Please try again.');
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) {
      return;
    }
    
    setError('');
    setSuccess('');
    
    try {
      const result = await appointmentService.updateAppointment(appointmentId, { 
        status: 'cancelled' 
      });
      
      if (result.success) {
        setSuccess('Appointment cancelled successfully!');
        await loadAppointments(user.$id);
      } else {
        setError(result.error || 'Failed to cancel appointment');
      }
    } catch (error) {
      console.error('❌ Error cancelling appointment:', error);
      setError('Failed to cancel appointment. Please try again.');
    }
  };

  const handleReschedule = (appointment) => {
    handleEdit(appointment);
    setFormData(prev => ({ ...prev, status: 'rescheduled' }));
  };

  const handleComplete = async (appointmentId) => {
    try {
      const result = await appointmentService.updateAppointment(appointmentId, { 
        status: 'completed' 
      });
      
      if (result.success) {
        setSuccess('Appointment marked as completed!');
        await loadAppointments(user.$id);
      }
    } catch (error) {
      setError('Failed to complete appointment');
    }
  };

  const resetForm = () => {
    setFormData({
      doctorName: '',
      appointmentType: '',
      date: '',
      time: '',
      location: '',
      notes: '',
      reminder: true,
      reminderTime: '30',
      status: 'scheduled'
    });
    setErrors({});
    setShowForm(false);
    setIsEditing(false);
    setEditingId(null);
  };

  const getStatusColor = (status) => {
    const statusOption = statusOptions.find(opt => opt.value === status);
    return statusOption ? statusOption.color : '#6B7280';
  };

  const getStatusLabel = (status) => {
    const statusOption = statusOptions.find(opt => opt.value === status);
    return statusOption ? statusOption.label : status;
  };

  const getStatusIcon = (status) => {
    const statusOption = statusOptions.find(opt => opt.value === status);
    return statusOption ? statusOption.icon : '📅';
  };

  const getAppointmentIcon = (type) => {
    const icons = {
      'General Check-up': '👨‍⚕️',
      'Dental': '🦷',
      'Eye Exam': '👁️',
      'Cardiology': '❤️',
      'Dermatology': '🔬',
      'Orthopedics': '🦴',
      'Pediatrics': '👶',
      'Gynecology': '🌸',
      'Neurology': '🧠',
      'Psychiatry': '🧘',
      'Physical Therapy': '💪',
      'Blood Test': '🩸',
      'Vaccination': '💉',
      'Follow-up': '📝',
      'Consultation': '💬',
      'Surgery': '🔪',
      'Emergency': '🚨',
      'X-Ray': '🩻',
      'MRI Scan': '🧲',
      'Ultrasound': '📡',
      'Other': '📅'
    };
    return icons[type] || '📅';
  };

  const getUpcomingAppointments = () => {
    const now = new Date();
    return appointments.filter(apt => 
      new Date(apt.date) > now && 
      !['cancelled', 'completed', 'no-show'].includes(apt.status)
    ).slice(0, 3);
  };

  const formatDateTime = (dateString) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const aptDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      
      let dateFormat = date.toLocaleDateString('en-US', { 
        weekday: 'short', 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      });
      
      let relativeDate = '';
      const diffDays = Math.floor((aptDate - today) / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) relativeDate = 'Today';
      else if (diffDays === 1) relativeDate = 'Tomorrow';
      else if (diffDays === -1) relativeDate = 'Yesterday';
      else if (diffDays < 0) relativeDate = `${Math.abs(diffDays)} days ago`;
      else if (diffDays > 0) relativeDate = `In ${diffDays} days`;
      
      return {
        date: dateFormat,
        time: date.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        relativeDate,
        isPast: date < now,
        isToday: aptDate.getTime() === today.getTime(),
        isTomorrow: diffDays === 1
      };
    } catch (error) {
      return {
        date: 'Invalid Date',
        time: '',
        relativeDate: '',
        isPast: false,
        isToday: false,
        isTomorrow: false
      };
    }
  };

  const renderStats = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const total = appointments.length;
    const upcoming = appointments.filter(apt => 
      new Date(apt.date) > now && 
      !['cancelled', 'completed', 'no-show'].includes(apt.status)
    ).length;
    
    const past = appointments.filter(apt => 
      new Date(apt.date) < now
    ).length;
    
    const todayCount = appointments.filter(apt => {
      const aptDate = new Date(apt.date);
      return aptDate.toDateString() === today.toDateString();
    }).length;
    
    const cancelled = appointments.filter(apt => 
      apt.status === 'cancelled'
    ).length;
    
    const completed = appointments.filter(apt => 
      apt.status === 'completed'
    ).length;

    return (
      <div className="stats-grid">
        <div className="stat-card" onClick={() => setActiveFilter('all')}>
          <div className="stat-icon">📊</div>
          <div className="stat-info">
            <h4>Total</h4>
            <div className="stat-value">{total}</div>
            <div className="stat-label">All Appointments</div>
          </div>
        </div>
        
        <div className="stat-card" onClick={() => setActiveFilter('upcoming')}>
          <div className="stat-icon">⏳</div>
          <div className="stat-info">
            <h4>Upcoming</h4>
            <div className="stat-value">{upcoming}</div>
            <div className="stat-label">Scheduled</div>
          </div>
        </div>
        
        <div className="stat-card" onClick={() => setActiveFilter('today')}>
          <div className="stat-icon">📌</div>
          <div className="stat-info">
            <h4>Today</h4>
            <div className="stat-value">{todayCount}</div>
            <div className="stat-label">Appointments</div>
          </div>
        </div>
        
        <div className="stat-card" onClick={() => setActiveFilter('completed')}>
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <h4>Completed</h4>
            <div className="stat-value">{completed}</div>
            <div className="stat-label">Done</div>
          </div>
        </div>
      </div>
    );
  };

  const renderAppointmentForm = () => (
    <div className={`appointment-form-container ${showForm ? 'active' : ''}`}>
      <div className="form-header">
        <h3>{isEditing ? '✏️ Edit Appointment' : '➕ Schedule New Appointment'}</h3>
        <button className="close-form" onClick={resetForm}>×</button>
      </div>
      
      <form onSubmit={handleSubmit} className="appointment-form">
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="doctorName">
              Doctor/Hospital Name *
              {errors.doctorName && <span className="error-indicator">!</span>}
            </label>
            <input
              type="text"
              id="doctorName"
              name="doctorName"
              value={formData.doctorName}
              onChange={handleInputChange}
              className={`form-input ${errors.doctorName ? 'error' : ''}`}
              placeholder="Dr. John Smith or Hospital Name"
              disabled={isLoading}
            />
            {errors.doctorName && <span className="error-message">{errors.doctorName}</span>}
          </div>
          
          <div className="form-group">
            <label htmlFor="appointmentType">
              Appointment Type *
              {errors.appointmentType && <span className="error-indicator">!</span>}
            </label>
            <select
              id="appointmentType"
              name="appointmentType"
              value={formData.appointmentType}
              onChange={handleInputChange}
              className={`form-input ${errors.appointmentType ? 'error' : ''}`}
              disabled={isLoading}
            >
              <option value="">Select Type</option>
              {appointmentTypes.map(type => (
                <option key={type} value={type}>
                  {getAppointmentIcon(type)} {type}
                </option>
              ))}
            </select>
            {errors.appointmentType && <span className="error-message">{errors.appointmentType}</span>}
          </div>
          
          <div className="form-group">
            <label htmlFor="date">
              Date *
              {errors.date && <span className="error-indicator">!</span>}
            </label>
            <input
              type="date"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              className={`form-input ${errors.date ? 'error' : ''}`}
              min={new Date().toISOString().split('T')[0]}
              disabled={isLoading}
            />
            {errors.date && <span className="error-message">{errors.date}</span>}
          </div>
          
          <div className="form-group">
            <label htmlFor="time">
              Time *
              {errors.time && <span className="error-indicator">!</span>}
            </label>
            <input
              type="time"
              id="time"
              name="time"
              value={formData.time}
              onChange={handleInputChange}
              className={`form-input ${errors.time ? 'error' : ''}`}
              disabled={isLoading}
            />
            {errors.time && <span className="error-message">{errors.time}</span>}
          </div>
          
          <div className="form-group">
            <label htmlFor="location">Location</label>
            <input
              type="text"
              id="location"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              className="form-input"
              placeholder="Hospital address or clinic name"
              disabled={isLoading}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="status">Status</label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              className="form-input"
              disabled={isLoading}
            >
              {statusOptions.map(option => (
                <option key={option.value} value={option.value} style={{ color: option.color }}>
                  {option.icon} {option.label}
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group full-width">
            <label htmlFor="notes">Notes (Optional)</label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              className="form-textarea"
              placeholder="Any special instructions, symptoms to discuss, or preparation needed"
              rows="3"
              disabled={isLoading}
            />
            <div className="textarea-counter">{formData.notes.length}/500</div>
          </div>
          
          <div className="form-group reminder-group full-width">
            <div className="reminder-header">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="reminder"
                  checked={formData.reminder}
                  onChange={handleInputChange}
                  disabled={isLoading}
                />
                <span className="checkmark"></span>
                <span className="reminder-label">🔔 Set Reminder</span>
              </label>
            </div>
            
            {formData.reminder && (
              <div className="reminder-options">
                <select
                  name="reminderTime"
                  value={formData.reminderTime}
                  onChange={handleInputChange}
                  className="form-input reminder-select"
                  disabled={isLoading}
                >
                  {reminderTimes.map(time => (
                    <option key={time.value} value={time.value}>
                      {time.label}
                    </option>
                  ))}
                </select>
                <span className="reminder-hint">
                  You'll receive a notification before your appointment
                </span>
              </div>
            )}
          </div>
        </div>
        
        <div className="form-actions">
          <button 
            type="button" 
            className="btn btn-secondary" 
            onClick={resetForm}
            disabled={isLoading}
          >
            Cancel
          </button>
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="loading-spinner-small"></span>
                {isEditing ? 'Updating...' : 'Scheduling...'}
              </>
            ) : (
              isEditing ? 'Update Appointment' : 'Schedule Appointment'
            )}
          </button>
        </div>
      </form>
    </div>
  );

  const renderAppointmentCard = (appointment) => {
    if (!appointment) return null;
    
    const { date, time, relativeDate, isPast, isToday, isTomorrow } = formatDateTime(appointment.date);
    const statusColor = getStatusColor(appointment.status);
    const statusLabel = getStatusLabel(appointment.status);
    const statusIcon = getStatusIcon(appointment.status);
    const appointmentIcon = getAppointmentIcon(appointment.appointmentType);
    
    return (
      <div className="appointment-card" key={appointment.$id}>
        <div className="appointment-icon" style={{ backgroundColor: `${statusColor}20` }}>
          {appointmentIcon}
        </div>
        
        <div className="appointment-content">
          <div className="appointment-header">
            <div className="header-left">
              <h4 title={appointment.doctorName}>{appointment.doctorName}</h4>
              <div className="appointment-meta">
                <span className="appointment-type">
                  {appointmentIcon} {appointment.appointmentType}
                </span>
                {(isToday || isTomorrow || relativeDate) && (
                  <span className={`date-badge ${isToday ? 'today' : isTomorrow ? 'tomorrow' : ''}`}>
                    {isToday ? '🎯 Today' : isTomorrow ? '📆 Tomorrow' : relativeDate}
                  </span>
                )}
              </div>
            </div>
            <span 
              className="appointment-status"
              style={{ backgroundColor: `${statusColor}15`, color: statusColor, borderLeft: `3px solid ${statusColor}` }}
            >
              {statusIcon} {statusLabel}
            </span>
          </div>
          
          <div className="appointment-details">
            <div className="detail-item">
              <span className="detail-label">📅 Date:</span>
              <span className="detail-value">{date}</span>
            </div>
            
            <div className="detail-item">
              <span className="detail-label">⏰ Time:</span>
              <span className="detail-value">{time}</span>
            </div>
            
            {appointment.location && (
              <div className="detail-item">
                <span className="detail-label">📍 Location:</span>
                <span className="detail-value">{appointment.location}</span>
              </div>
            )}
            
            {appointment.notes && (
              <div className="detail-item">
                <span className="detail-label">📝 Notes:</span>
                <span className="detail-value notes" title={appointment.notes}>
                  {appointment.notes.length > 50 ? appointment.notes.substring(0, 50) + '...' : appointment.notes}
                </span>
              </div>
            )}
            
            {appointment.reminder && (
              <div className="detail-item">
                <span className="detail-label">🔔 Reminder:</span>
                <span className="detail-value">
                  {reminderTimes.find(t => t.value === appointment.reminderTime)?.label || '30 minutes before'}
                </span>
              </div>
            )}
            
            <div className="detail-item">
              <span className="detail-label">🆔 ID:</span>
              <span className="detail-value id">{appointment.$id.substring(0, 8)}...</span>
            </div>
          </div>
          
          <div className="appointment-actions">
            <button 
              className="action-btn view"
              onClick={() => handleEdit(appointment)}
              title="View/Edit Details"
            >
              👁️ View
            </button>
            
            {appointment.status === 'scheduled' && !isPast && (
              <>
                <button 
                  className="action-btn reschedule"
                  onClick={() => handleReschedule(appointment)}
                  title="Reschedule Appointment"
                >
                  🔄 Reschedule
                </button>
                <button 
                  className="action-btn cancel"
                  onClick={() => handleCancelAppointment(appointment.$id)}
                  title="Cancel Appointment"
                >
                  ❌ Cancel
                </button>
                <button 
                  className="action-btn complete"
                  onClick={() => handleComplete(appointment.$id)}
                  title="Mark as Completed"
                >
                  ✅ Complete
                </button>
              </>
            )}
            
            {appointment.status === 'scheduled' && isPast && (
              <button 
                className="action-btn mark-complete"
                onClick={() => handleComplete(appointment.$id)}
              >
                ✅ Mark Complete
              </button>
            )}
            
            {['cancelled', 'completed', 'no-show'].includes(appointment.status) && (
              <button 
                className="action-btn delete"
                onClick={() => handleDelete(appointment.$id)}
                title="Delete Permanently"
              >
                🗑️ Delete
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderUpcomingSection = () => {
    const upcoming = getUpcomingAppointments();
    
    if (upcoming.length === 0) {
      if (appointments.length > 0) {
        return (
          <div className="upcoming-section">
            <h3>📌 No Upcoming Appointments</h3>
            <p className="upcoming-empty">All your appointments are either past or completed.</p>
          </div>
        );
      }
      return null;
    }
    
    return (
      <div className="upcoming-section">
        <h3>📌 Upcoming Appointments</h3>
        <div className="upcoming-grid">
          {upcoming.map(appointment => {
            const { date, time, relativeDate } = formatDateTime(appointment.date);
            const icon = getAppointmentIcon(appointment.appointmentType);
            
            return (
              <div key={appointment.$id} className="upcoming-card">
                <div className="upcoming-icon">{icon}</div>
                <div className="upcoming-content">
                  <h4 title={appointment.doctorName}>
                    {appointment.doctorName.length > 20 
                      ? appointment.doctorName.substring(0, 20) + '...' 
                      : appointment.doctorName}
                  </h4>
                  <p className="upcoming-date">
                    <span className="date">{date}</span>
                    {relativeDate && <span className="relative-date">{relativeDate}</span>}
                  </p>
                  <span className="upcoming-time">{time}</span>
                  <span className="upcoming-type">{appointment.appointmentType}</span>
                </div>
                <button 
                  className="view-details-btn"
                  onClick={() => handleEdit(appointment)}
                  title="View Details"
                >
                  👁️ View
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderEmptyState = () => (
    <div className="empty-state">
      <div className="empty-icon">📅</div>
      <h3>No appointments found</h3>
      <p>
        {activeFilter === 'all' && searchQuery === ''
          ? "You haven't scheduled any appointments yet."
          : `No ${activeFilter} appointments found${searchQuery ? ` matching "${searchQuery}"` : ''}.`
        }
      </p>
      <div className="empty-actions">
        <button 
          className="btn btn-primary"
          onClick={() => setShowForm(true)}
        >
          Schedule Your First Appointment
        </button>
        {searchQuery && (
          <button 
            className="btn btn-secondary"
            onClick={() => setSearchQuery('')}
          >
            Clear Search
          </button>
        )}
        {activeFilter !== 'all' && (
          <button 
            className="btn btn-secondary"
            onClick={() => setActiveFilter('all')}
          >
            Show All Appointments
          </button>
        )}
      </div>
    </div>
  );

  if (isLoading && appointments.length === 0) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading appointments...</p>
        <p className="loading-subtext">This may take a few moments</p>
      </div>
    );
  }

  return (
    <div className="appointments-page">
      {/* Header */}
      <div className="appointments-header">
        <div>
          <h1>📅 Appointments</h1>
          <p>Manage your medical appointments and consultations</p>
        </div>
        <button 
          className="btn btn-primary new-appointment-btn"
          onClick={() => setShowForm(true)}
          disabled={isLoading}
        >
          <span className="btn-icon">+</span>
          New Appointment
        </button>
      </div>

      {/* Messages */}
      {error && (
        <div className="message-banner error">
          <span className="message-icon">⚠️</span>
          <span className="message-text">{error}</span>
          <button className="message-close" onClick={() => setError('')}>×</button>
        </div>
      )}
      
      {success && (
        <div className="message-banner success">
          <span className="message-icon">✅</span>
          <span className="message-text">{success}</span>
          <button className="message-close" onClick={() => setSuccess('')}>×</button>
        </div>
      )}

      {/* Debug Info (Development only) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="debug-info">
          <div className="debug-header">
            <span>🔧 Debug Info</span>
            <button onClick={loadUserAndAppointments}>🔄 Refresh</button>
          </div>
          <div className="debug-details">
            <p><strong>User:</strong> {user ? user.$id : 'Not logged in'}</p>
            <p><strong>Appointments in state:</strong> {appointments.length}</p>
            <p><strong>Filtered appointments:</strong> {filteredAppointments.length}</p>
            <p><strong>Active filter:</strong> {activeFilter}</p>
            <p><strong>Search query:</strong> {searchQuery || '(empty)'}</p>
          </div>
        </div>
      )}

      {/* Stats */}
      {appointments.length > 0 && renderStats()}

      {/* Upcoming Appointments */}
      {renderUpcomingSection()}

      {/* Filters & Search */}
      <div className="filters-section">
        <div className="filters">
          {filters.map(filter => (
            <button
              key={filter.id}
              className={`filter-btn ${activeFilter === filter.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(filter.id)}
              disabled={isLoading}
              title={filter.label}
            >
              <span className="filter-icon">{filter.icon}</span>
              <span className="filter-label">{filter.label}</span>
            </button>
          ))}
        </div>
        
        <div className="search-box">
          <input
            type="text"
            placeholder="Search appointments by doctor, type, or location..."
            className="search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={isLoading}
          />
          <button className="search-btn">🔍</button>
          {searchQuery && (
            <button 
              className="clear-search-btn"
              onClick={() => setSearchQuery('')}
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Appointment Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={resetForm}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            {renderAppointmentForm()}
          </div>
        </div>
      )}

      {/* Appointments List */}
      <div className="appointments-list">
        {isLoading && appointments.length > 0 ? (
          <div className="loading-overlay">
            <div className="loading-spinner"></div>
            <p>Updating appointments...</p>
          </div>
        ) : filteredAppointments.length > 0 ? (
          <>
            <div className="list-header">
              <h3>
                {searchQuery ? 'Search Results' : activeFilter === 'all' ? 'All Appointments' : filters.find(f => f.id === activeFilter)?.label}
                <span className="count-badge">{filteredAppointments.length}</span>
              </h3>
              <div className="list-actions">
                <button 
                  className="action-icon"
                  onClick={loadUserAndAppointments}
                  title="Refresh"
                >
                  🔄
                </button>
                <button 
                  className="action-icon"
                  onClick={() => window.print()}
                  title="Print"
                >
                  🖨️
                </button>
              </div>
            </div>
            <div className="appointments-grid">
              {filteredAppointments.map(renderAppointmentCard)}
            </div>
          </>
        ) : (
          renderEmptyState()
        )}
      </div>

      {/* Quick Stats Footer */}
      {appointments.length > 0 && (
        <div className="quick-stats-footer">
          <div className="quick-stat">
            <span className="stat-icon">📊</span>
            <div>
              <span className="stat-value">{appointments.length}</span>
              <span className="stat-label">Total</span>
            </div>
          </div>
          <div className="quick-stat">
            <span className="stat-icon">✅</span>
            <div>
              <span className="stat-value">
                {appointments.filter(a => a.status === 'completed').length}
              </span>
              <span className="stat-label">Completed</span>
            </div>
          </div>
          <div className="quick-stat">
            <span className="stat-icon">⏳</span>
            <div>
              <span className="stat-value">
                {appointments.filter(a => 
                  new Date(a.date) > new Date() && a.status === 'scheduled'
                ).length}
              </span>
              <span className="stat-label">Upcoming</span>
            </div>
          </div>
          <div className="quick-stat">
            <span className="stat-icon">🎯</span>
            <div>
              <span className="stat-value">
                {appointments.filter(a => {
                  const aptDate = new Date(a.date);
                  const today = new Date();
                  return aptDate.toDateString() === today.toDateString();
                }).length}
              </span>
              <span className="stat-label">Today</span>
            </div>
          </div>
        </div>
      )}

      {/* Help Tooltip */}
      <div className="help-tooltip">
        <span className="tooltip-icon">ℹ️</span>
        <div className="tooltip-content">
          <p><strong>Tip:</strong> Click on any stat card to filter appointments</p>
          <p>Double-click an appointment to quickly edit it</p>
        </div>
      </div>
    </div>
  );
};

export default Appointments;