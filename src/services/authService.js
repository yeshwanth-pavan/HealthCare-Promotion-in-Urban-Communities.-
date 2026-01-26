import { account, ID } from "../appwrite/config";
import { userProfileService } from '../services/userService'; // Optional: for profile creation

export const authService = {
  // ============================================
  // REGISTRATION
  // ============================================
  
  /**
   * Register a new user with profile
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {Object} userData - Additional user profile data
   * @returns {Promise<Object>} Registration result
   */
  async register(email, password, userData = {}) {
    try {
      console.log('🔐 Starting registration for:', email);
      
      // Validate input
      if (!email || !password) {
        throw new Error('Email and password are required');
      }
      
      if (password.length < 8) {
        throw new Error('Password must be at least 8 characters long');
      }
      
      // 1. Create user account in Appwrite Auth
      const user = await account.create(
        ID.unique(), // Auto-generated user ID
        email,
        password,
        userData.name || email.split('@')[0] // Default name from email
      );
      
      console.log('✅ User account created:', user.$id);
      
      // 2. Create session for immediate login
      await this.login(email, password);
      
      // 3. Create user profile in database (optional)
      if (userData && Object.keys(userData).length > 0) {
        try {
          await userProfileService.createUserProfile(user.$id, {
            userId: user.$id,
            email: email,
            name: userData.name || '',
            age: userData.age || null,
            gender: userData.gender || '',
            height: userData.height || null,
            weight: userData.weight || null,
            medicalConditions: userData.medicalConditions || '',
            allergies: userData.allergies || '',
            dietaryPreferences: userData.dietaryPreferences || '',
            physicalActivityLevel: userData.physicalActivityLevel || 'moderate',
            healthGoals: userData.healthGoals || '',
            contactInfo: userData.contactInfo || '',
            createdAt: new Date().toISOString()
          });
          console.log('✅ User profile created');
        } catch (profileError) {
          console.warn('⚠️ Profile creation failed, but account was created:', profileError);
          // Don't fail registration if profile creation fails
        }
      }
      
      return {
        success: true,
        user: user,
        message: 'Registration successful!',
        session: await account.getSession('current')
      };
      
    } catch (error) {
      console.error('❌ Registration error:', error);
      
      // Handle specific Appwrite errors
      let errorMessage = error.message || 'Registration failed';
      
      if (error.message.includes('already exists')) {
        errorMessage = 'An account with this email already exists';
      } else if (error.message.includes('password')) {
        errorMessage = 'Password is too weak. Use at least 8 characters';
      } else if (error.message.includes('email')) {
        errorMessage = 'Please enter a valid email address';
      }
      
      return {
        success: false,
        error: errorMessage,
        code: error.code || 'UNKNOWN_ERROR'
      };
    }
  },

  // ============================================
  // LOGIN
  // ============================================
  
  /**
   * Login user with email and password
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<Object>} Login result
   */
  async login(email, password) {
    try {
      console.log('🔐 Attempting login for:', email);
      
      // Validate input
      if (!email || !password) {
        throw new Error('Email and password are required');
      }
      
      // Create email/password session
      const session = await account.createEmailPasswordSession(email, password);
      
      console.log('✅ Login successful, session created:', session.$id);
      
      // Get user details
      const user = await account.get();
      
      return {
        success: true,
        user: user,
        session: session,
        message: 'Login successful!'
      };
      
    } catch (error) {
      console.error('❌ Login error:', error);
      
      let errorMessage = 'Login failed. Please check your credentials';
      
      if (error.message.includes('Invalid credentials')) {
        errorMessage = 'Invalid email or password';
      } else if (error.message.includes('rate limit')) {
        errorMessage = 'Too many attempts. Please try again later';
      } else if (error.message.includes('User account is blocked')) {
        errorMessage = 'Account is blocked. Please contact support';
      }
      
      return {
        success: false,
        error: errorMessage,
        code: error.code || 'AUTH_FAILED'
      };
    }
  },

  // ============================================
  // LOGOUT
  // ============================================
  
  /**
   * Logout current user
   * @returns {Promise<Object>} Logout result
   */
  async logout() {
    try {
      console.log('🚪 Logging out...');
      
      // Delete current session
      await account.deleteSession('current');
      
      console.log('✅ Logout successful');
      
      return {
        success: true,
        message: 'Logged out successfully'
      };
      
    } catch (error) {
      console.error('❌ Logout error:', error);
      
      return {
        success: false,
        error: 'Failed to logout. Please try again',
        code: error.code || 'LOGOUT_FAILED'
      };
    }
  },

  // ============================================
  // GET CURRENT USER
  // ============================================
  
  /**
   * Get currently logged in user
   * @returns {Promise<Object|null>} User object or null
   */
  async getCurrentUser() {
    try {
      const user = await account.get();
      console.log('👤 Current user:', user ? user.$id : 'No user');
      return user;
    } catch (error) {
      console.log('👤 No active session');
      return null;
    }
  },

  // ============================================
  // SESSION MANAGEMENT
  // ============================================
  
  /**
   * Create email session (alias for login for compatibility)
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<Object>} Session result
   */
  async createEmailSession(email, password) {
    return this.login(email, password);
  },

  /**
   * Delete session (alias for logout for compatibility)
   * @param {string} sessionId - Session ID (defaults to 'current')
   * @returns {Promise<Object>} Deletion result
   */
  async deleteSession(sessionId = 'current') {
    try {
      await account.deleteSession(sessionId);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // ============================================
  // SESSION VERIFICATION
  // ============================================
  
  /**
   * Check if user is logged in
   * @returns {Promise<boolean>} True if logged in
   */
  async isLoggedIn() {
    try {
      await account.get();
      return true;
    } catch (error) {
      return false;
    }
  },

  /**
   * Get current session
   * @returns {Promise<Object|null>} Current session or null
   */
  async getCurrentSession() {
    try {
      const session = await account.getSession('current');
      return session;
    } catch (error) {
      return null;
    }
  },

  /**
   * Get all active sessions
   * @returns {Promise<Array>} List of sessions
   */
  async getSessions() {
    try {
      const sessions = await account.listSessions();
      return sessions;
    } catch (error) {
      console.error('Error getting sessions:', error);
      return [];
    }
  },

  // ============================================
  // ACCOUNT MANAGEMENT
  // ============================================
  
  /**
   * Update user account information
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>} Update result
   */
  async updateAccount(updates) {
    try {
      console.log('✏️ Updating account...');
      
      const result = {};
      
      if (updates.name) {
        result.name = updates.name;
        await account.updateName(updates.name);
        console.log('✅ Name updated');
      }
      
      if (updates.email) {
        result.email = updates.email;
        await account.updateEmail(updates.email, updates.password);
        console.log('✅ Email updated');
      }
      
      if (updates.password && updates.newPassword) {
        await account.updatePassword(updates.newPassword, updates.password);
        console.log('✅ Password updated');
      }
      
      return {
        success: true,
        message: 'Account updated successfully',
        data: result
      };
      
    } catch (error) {
      console.error('❌ Account update error:', error);
      
      return {
        success: false,
        error: error.message || 'Failed to update account'
      };
    }
  },

  /**
   * Delete user account
   * @returns {Promise<Object>} Deletion result
   */
  async deleteAccount() {
    try {
      console.log('🗑️ Deleting account...');
      await account.delete();
      
      console.log('✅ Account deleted');
      return {
        success: true,
        message: 'Account deleted successfully'
      };
      
    } catch (error) {
      console.error('❌ Account deletion error:', error);
      
      return {
        success: false,
        error: error.message || 'Failed to delete account'
      };
    }
  },

  // ============================================
  // PASSWORD RECOVERY
  // ============================================
  
  /**
   * Request password reset
   * @param {string} email - User email
   * @param {string} resetUrl - Reset URL
   * @returns {Promise<Object>} Reset request result
   */
  async requestPasswordReset(email, resetUrl) {
    try {
      console.log('🔑 Requesting password reset for:', email);
      
      await account.createRecovery(email, resetUrl);
      
      console.log('✅ Password reset requested');
      
      return {
        success: true,
        message: 'Password reset instructions sent to your email'
      };
      
    } catch (error) {
      console.error('❌ Password reset request error:', error);
      
      let errorMessage = 'Failed to request password reset';
      
      if (error.message.includes('not found')) {
        errorMessage = 'No account found with this email';
      }
      
      return {
        success: false,
        error: errorMessage
      };
    }
  },

  /**
   * Complete password reset
   * @param {string} userId - User ID
   * @param {string} secret - Reset secret
   * @param {string} password - New password
   * @param {string} confirmPassword - Confirm new password
   * @returns {Promise<Object>} Reset completion result
   */
  async completePasswordReset(userId, secret, password, confirmPassword) {
    try {
      if (password !== confirmPassword) {
        throw new Error('Passwords do not match');
      }
      
      if (password.length < 8) {
        throw new Error('Password must be at least 8 characters long');
      }
      
      await account.updateRecovery(userId, secret, password, confirmPassword);
      
      return {
        success: true,
        message: 'Password reset successful. You can now login with your new password'
      };
      
    } catch (error) {
      console.error('❌ Password reset completion error:', error);
      
      return {
        success: false,
        error: error.message || 'Failed to reset password'
      };
    }
  },

  // ============================================
  // VERIFICATION
  // ============================================
  
  /**
   * Request email verification
   * @param {string} redirectUrl - Redirect URL after verification
   * @returns {Promise<Object>} Verification request result
   */
  async requestVerification(redirectUrl) {
    try {
      await account.createVerification(redirectUrl);
      
      return {
        success: true,
        message: 'Verification email sent'
      };
      
    } catch (error) {
      console.error('❌ Verification request error:', error);
      return {
        success: false,
        error: error.message || 'Failed to send verification'
      };
    }
  },

  /**
   * Complete email verification
   * @param {string} userId - User ID
   * @param {string} secret - Verification secret
   * @returns {Promise<Object>} Verification completion result
   */
  async completeVerification(userId, secret) {
    try {
      await account.updateVerification(userId, secret);
      
      return {
        success: true,
        message: 'Email verified successfully'
      };
      
    } catch (error) {
      console.error('❌ Verification completion error:', error);
      return {
        success: false,
        error: error.message || 'Failed to verify email'
      };
    }
  },

  // ============================================
  // ACCOUNT INFO
  // ============================================
  
  /**
   * Get account preferences
   * @returns {Promise<Object>} Account preferences
   */
  async getPreferences() {
    try {
      const prefs = await account.getPrefs();
      return prefs;
    } catch (error) {
      console.error('Error getting preferences:', error);
      return {};
    }
  },

  /**
   * Update account preferences
   * @param {Object} preferences - New preferences
   * @returns {Promise<Object>} Update result
   */
  async updatePreferences(preferences) {
    try {
      await account.updatePrefs(preferences);
      return { success: true, message: 'Preferences updated' };
    } catch (error) {
      console.error('Error updating preferences:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Get account sessions
   * @returns {Promise<Array>} List of sessions
   */
  async getAccountSessions() {
    try {
      const sessions = await account.listSessions();
      return sessions.sessions;
    } catch (error) {
      console.error('Error getting sessions:', error);
      return [];
    }
  },

  // ============================================
  // SECURITY
  // ============================================
  
  /**
   * Create anonymous session
   * @returns {Promise<Object>} Session result
   */
  async createAnonymousSession() {
    try {
      const session = await account.createAnonymousSession();
      return {
        success: true,
        session: session
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Create session from OAuth2
   * @param {string} provider - OAuth provider (google, github, etc.)
   * @param {string} successUrl - Success redirect URL
   * @param {string} failureUrl - Failure redirect URL
   * @returns {Promise<Object>} OAuth URL
   */
  async createOAuth2Session(provider, successUrl, failureUrl) {
    try {
      const url = await account.createOAuth2Session(
        provider,
        successUrl,
        failureUrl
      );
      return {
        success: true,
        url: url
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  },

  // ============================================
  // HELPER FUNCTIONS
  // ============================================
  
  /**
   * Validate email format
   * @param {string} email - Email to validate
   * @returns {boolean} True if valid
   */
  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  /**
   * Validate password strength
   * @param {string} password - Password to validate
   * @returns {Object} Validation result
   */
  validatePassword(password) {
    const validations = {
      length: password.length >= 8,
      hasUpperCase: /[A-Z]/.test(password),
      hasLowerCase: /[a-z]/.test(password),
      hasNumbers: /\d/.test(password),
      hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };
    
    const isValid = Object.values(validations).every(v => v);
    const score = Object.values(validations).filter(v => v).length;
    
    return {
      isValid,
      score,
      validations
    };
  },

  /**
   * Get authentication state (for React context)
   * @returns {Promise<Object>} Auth state
   */
  async getAuthState() {
    try {
      const user = await this.getCurrentUser();
      const session = await this.getCurrentSession();
      
      return {
        isAuthenticated: !!user,
        user: user,
        session: session,
        isLoading: false
      };
    } catch (error) {
      return {
        isAuthenticated: false,
        user: null,
        session: null,
        isLoading: false,
        error: error.message
      };
    }
  },

  /**
   * Refresh session (if needed)
   * @returns {Promise<Object>} Refresh result
   */
  async refreshSession() {
    try {
      const session = await account.getSession('current');
      
      // Check if session is about to expire (within 5 minutes)
      const expiresAt = new Date(session.expire);
      const now = new Date();
      const fiveMinutes = 5 * 60 * 1000;
      
      if (expiresAt - now < fiveMinutes) {
        // Create new session
        const user = await account.get();
        const newSession = await account.createSession(user.$id, 'refresh');
        
        return {
          success: true,
          session: newSession,
          message: 'Session refreshed'
        };
      }
      
      return {
        success: true,
        session: session,
        message: 'Session is still valid'
      };
      
    } catch (error) {
      return {
        success: false,
        error: 'Failed to refresh session'
      };
    }
  },

  // ============================================
  // DEBUG & TESTING
  // ============================================
  
  /**
   * Test authentication connection
   * @returns {Promise<Object>} Test result
   */
  async testAuthConnection() {
    try {
      console.log('🧪 Testing authentication connection...');
      
      // Try to get current user
      const user = await this.getCurrentUser();
      
      // Try to create a test session if no user
      if (!user) {
        console.log('No active session, testing anonymous login...');
        const result = await this.createAnonymousSession();
        if (!result.success) {
          throw new Error('Anonymous session failed');
        }
      }
      
      console.log('✅ Authentication test passed');
      
      return {
        success: true,
        user: user,
        message: 'Authentication service is working'
      };
      
    } catch (error) {
      console.error('❌ Authentication test failed:', error);
      
      return {
        success: false,
        error: error.message || 'Authentication service is not available',
        code: 'AUTH_TEST_FAILED'
      };
    }
  },

  /**
   * Clear all user data (for testing/dev)
   * @returns {Promise<Object>} Clear result
   */
  async clearAllData() {
    try {
      // Delete all sessions
      const sessions = await account.listSessions();
      for (const session of sessions.sessions) {
        await account.deleteSession(session.$id);
      }
      
      // Clear local storage (if any)
      localStorage.clear();
      sessionStorage.clear();
      
      console.log('🧹 All authentication data cleared');
      
      return {
        success: true,
        message: 'All authentication data cleared'
      };
      
    } catch (error) {
      console.error('Error clearing data:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
};

export default authService;

// // Signup new user
// export const signupUser = async (email, password, name) => {
//   const user = await account.create(ID.unique(), email, password, name);
//   return user;
// };

// // Login existing user
// export const loginUser = async (email, password) => {
//   const session = await account.createEmailSession(email, password);
//   return session;
// };

// // Logout current user
// export const logoutUser = async () => {
//   await account.deleteSession("current");
// };
