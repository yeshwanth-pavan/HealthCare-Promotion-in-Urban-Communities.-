// frontend/src/appwrite/config.js
import { Client, Account, Databases, Storage, Functions, Avatars, Query, ID } from 'appwrite';

export const DB_ID = "695ce9530028d7a3c453";
export const USER_COLLECTION = "user_profiles";

// Appwrite Configuration
const appwriteConfig = {
  // Your Appwrite Cloud Endpoint
  endpoint: process.env.REACT_APP_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1',
  
  // Your Project ID from Appwrite Console
  projectId: process.env.REACT_APP_APPWRITE_PROJECT_ID || '695ce69f0003628ff7f0',
  
  // Database ID
  databaseId: '695ce9530028d7a3c453',
  
  // Collection IDs (as per your setup)
  collections: {
    userProfiles: 'user_profiles',
    foodLogs: 'food_logs',
    exerciseLogs: 'exercise_logs',
    appointments: 'appointments',
    medications: 'medications',
    healthMetrics: 'health_metrics',
    waterLogs: 'water_logs',
    sleepLogs: 'sleep_logs',
    goals: 'goals',
    reminders: 'reminders',
    ai_chat_logs: 'ai_chat_logs',
    health_reports: 'health_reports'
  },
  
  // Storage Bucket IDs
  buckets: {
    foodImages: 'food_images',
    profilePictures: 'profile_pictures',
    healthDocuments: 'health_documents'
  },
  
  // Function IDs (for future use)
  functions: {
    dietPlanGenerator: 'diet_plan_generator',
    calorieCalculator: 'calorie_calculator',
    healthReport: 'health_report',
    appointmentReminder: 'appointment_reminder'
  }
};

// Initialize the Appwrite Client
const client = new Client();

client
  .setEndpoint(appwriteConfig.endpoint)
  .setProject(appwriteConfig.projectId);

// Initialize Services
const account = new Account(client);
const databases = new Databases(client);
const storage = new Storage(client);
const functions = new Functions(client);
const avatars = new Avatars(client);

// EXPORT Query and ID for use in components
export { Query, ID };

// ============================================
// AUTHENTICATION SERVICE (UPDATED)
// ============================================
const authService = {
  // Register New User
  registerUser: async (email, password, name) => {
    try {
      console.log('📝 Registering user:', email);
      
      // Create user account in Appwrite Auth
      const user = await account.create(
        ID.unique(), // User ID - auto-generated
        email,
        password,
        name
      );
      
      console.log('✅ User created:', user.$id);
      
      // Create session for immediate login
      await account.createEmailPasswordSession(email, password);
      
      console.log('✅ Session created');
      return user;
    } catch (error) {
      console.error('❌ Error registering user:', error);
      throw new Error(error.message || 'Registration failed');
    }
  },

  // Login User
  loginUser: async (email, password) => {
    try {
      console.log('🔐 Logging in:', email);
      
      // Create session
      const session = await account.createEmailPasswordSession(email, password);
      
      // Get user data
      const user = await account.get();
      
      console.log('✅ Login successful:', user.$id);
      return { user, session };
    } catch (error) {
      console.error('❌ Error logging in:', error);
      throw new Error(error.message || 'Login failed');
    }
  },

  // Logout User
  logoutUser: async () => {
    try {
      console.log('🚪 Logging out');
      return await account.deleteSession('current');
    } catch (error) {
      console.error('❌ Error logging out:', error);
      throw error;
    }
  },

  // Get Current User
  getCurrentUser: async () => {
    try {
      const user = await account.get();
      console.log('👤 Current user:', user ? user.$id : 'Not logged in');
      return user;
    } catch (error) {
      console.log('👤 No user session');
      return null;
    }
  },

  // Check if User is Logged In
  isLoggedIn: async () => {
    try {
      await account.get();
      return true;
    } catch (error) {
      return false;
    }
  },

  // Create Email Session (for appointments page compatibility)
  createEmailSession: async (email, password) => {
    try {
      return await account.createEmailPasswordSession(email, password);
    } catch (error) {
      console.error('Error creating session:', error);
      throw error;
    }
  },

  // Delete Session (for appointments page compatibility)
  deleteSession: async (sessionId = 'current') => {
    try {
      return await account.deleteSession(sessionId);
    } catch (error) {
      console.error('Error deleting session:', error);
      throw error;
    }
  },

  // Update User Account
  updateUserAccount: async (name, email, password) => {
    try {
      const updates = {};
      if (name) updates.name = name;
      if (email) updates.email = email;
      if (password) updates.password = password;
      
      return await account.updateName(name);
    } catch (error) {
      console.error('Error updating user account:', error);
      throw error;
    }
  },

  // Delete User Account
  deleteUserAccount: async () => {
    try {
      return await account.delete();
    } catch (error) {
      console.error('Error deleting user account:', error);
      throw error;
    }
  }
};

// ============================================
// APPOINTMENT SERVICE (COMPATIBLE WITH APPOINTMENTS PAGE)
// ============================================
const appointmentService = {
  // CREATE appointment (exactly what appointments page expects)
  async createAppointment(userId, appointmentData) {
    try {
      console.log('📅 Creating appointment for user:', userId);
      console.log('📊 Appointment data:', appointmentData);
      
      const document = await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.appointments,
        ID.unique(),
        {
          userId,
          doctorName: appointmentData.doctorName || '',
          appointmentType: appointmentData.appointmentType || '',
          date: appointmentData.date || new Date().toISOString(),
          location: appointmentData.location || '',
          notes: appointmentData.notes || '',
          reminder: appointmentData.reminder !== undefined ? appointmentData.reminder : true,
          reminderTime: appointmentData.reminderTime || '30',
          status: appointmentData.status || 'scheduled',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      );
      
      console.log('✅ Appointment created successfully:', document.$id);
      return { 
        success: true, 
        data: document,
        message: 'Appointment created successfully!' 
      };
    } catch (error) {
      console.error('❌ Create appointment error:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to create appointment'
      };
    }
  },

  // GET all user appointments (with includePast parameter)
  async getUserAppointments(userId, includePast = true) {
    try {
      console.log('🔍 Fetching appointments for user:', userId);
      console.log('📅 Include past appointments:', includePast);
      
      let queries = [Query.equal('userId', userId)];
      
      if (!includePast) {
        const now = new Date().toISOString();
        queries.push(Query.greaterThanEqual('date', now));
      }
      
      const response = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.collections.appointments,
        queries,
        1000, // Limit
        0,    // Offset
        undefined, // Search
        undefined, // Cursor
        [Query.orderAsc('date')] // Order
      );
      
      console.log(`✅ Found ${response.documents.length} appointments`);
      return { 
        success: true, 
        documents: response.documents,
        total: response.total 
      };
    } catch (error) {
      console.error('❌ Get appointments error:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to fetch appointments',
        documents: [],
        total: 0
      };
    }
  },

  // UPDATE appointment (for edit/cancel/complete)
  async updateAppointment(appointmentId, updates) {
    try {
      console.log('✏️ Updating appointment:', appointmentId);
      console.log('📝 Updates:', updates);
      
      const updatedData = {
        ...updates,
        updatedAt: new Date().toISOString()
      };
      
      const document = await databases.updateDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.appointments,
        appointmentId,
        updatedData
      );
      
      console.log('✅ Appointment updated successfully');
      return { 
        success: true, 
        data: document,
        message: 'Appointment updated successfully!' 
      };
    } catch (error) {
      console.error('❌ Update appointment error:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to update appointment' 
      };
    }
  },

  // DELETE appointment
  async deleteAppointment(appointmentId) {
    try {
      console.log('🗑️ Deleting appointment:', appointmentId);
      
      await databases.deleteDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.appointments,
        appointmentId
      );
      
      console.log('✅ Appointment deleted successfully');
      return { 
        success: true, 
        message: 'Appointment deleted successfully!' 
      };
    } catch (error) {
      console.error('❌ Delete appointment error:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to delete appointment' 
      };
    }
  },

  // GET appointment by ID
  async getAppointmentById(appointmentId) {
    try {
      const document = await databases.getDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.appointments,
        appointmentId
      );
      
      return { success: true, data: document };
    } catch (error) {
      console.error('Get appointment by ID error:', error);
      return { success: false, error: error.message };
    }
  },

  // GET upcoming appointments (for dashboard)
  async getUpcomingAppointments(userId, limit = 3) {
    try {
      const now = new Date().toISOString();
      
      const response = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.collections.appointments,
        [
          Query.equal('userId', userId),
          Query.greaterThan('date', now),
          Query.equal('status', 'scheduled')
        ],
        limit,
        0,
        undefined,
        undefined,
        [Query.orderAsc('date')]
      );
      
      return { 
        success: true, 
        documents: response.documents 
      };
    } catch (error) {
      console.error('Get upcoming appointments error:', error);
      return { 
        success: false, 
        error: error.message,
        documents: [] 
      };
    }
  }
};

// ============================================
// USER PROFILE SERVICE (UPDATED)
// ============================================
const userProfileService = {
  // Create or Update User Profile
  createUserProfile: async (userId, profileData) => {
    try {
      return await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.userProfiles,
        ID.unique(),
        {
          userId,
          ...profileData,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      );
    } catch (error) {
      console.error('Error creating user profile:', error);
      throw error;
    }
  },

  // Get User Profile by User ID
  getUserProfile: async (userId) => {
    try {
      const response = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.collections.userProfiles,
        [Query.equal('userId', userId)]
      );
      return response.documents[0] || null;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      throw error;
    }
  },

  // Update User Profile
  updateUserProfile: async (documentId, profileData) => {
    try {
      return await databases.updateDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.userProfiles,
        documentId,
        {
          ...profileData,
          updatedAt: new Date().toISOString()
        }
      );
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  },

  // Delete User Profile
  deleteUserProfile: async (documentId) => {
    try {
      return await databases.deleteDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.userProfiles,
        documentId
      );
    } catch (error) {
      console.error('Error deleting user profile:', error);
      throw error;
    }
  },

  // Get or Create User Profile (Helper)
  async getOrCreateProfile(userId, initialData = {}) {
    try {
      let profile = await this.getUserProfile(userId);
      
      if (!profile) {
        console.log('Creating new profile for user:', userId);
        profile = await this.createUserProfile(userId, {
          name: initialData.name || '',
          email: initialData.email || '',
          age: initialData.age || null,
          gender: initialData.gender || '',
          height: initialData.height || null,
          weight: initialData.weight || null,
          medicalConditions: initialData.medicalConditions || '',
          allergies: initialData.allergies || '',
          dietaryPreferences: initialData.dietaryPreferences || '',
          physicalActivityLevel: initialData.physicalActivityLevel || 'moderate',
          healthGoals: initialData.healthGoals || '',
          contactInfo: initialData.contactInfo || ''
        });
      }
      
      return profile;
    } catch (error) {
      console.error('Error in getOrCreateProfile:', error);
      throw error;
    }
  }
};

// ============================================
// FOOD LOG SERVICE (UPDATED)
// ============================================
const foodLogService = {
  // Create Food Log
  createFoodLog: async (userId, foodData) => {
    try {
      return await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.foodLogs,
        ID.unique(),
        {
          userId,
          ...foodData,
          date: foodData.date || new Date().toISOString(),
          createdAt: new Date().toISOString()
        }
      );
    } catch (error) {
      console.error('Error creating food log:', error);
      throw error;
    }
  },

  // Get Food Logs for a User
  getUserFoodLogs: async (userId, date = null) => {
    try {
      let queries = [Query.equal('userId', userId)];
      if (date) {
        queries.push(Query.greaterThanEqual('date', date));
        queries.push(Query.lessThan('date', new Date(new Date(date).getTime() + 86400000).toISOString()));
      }
      
      return await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.collections.foodLogs,
        queries,
        100,
        0,
        'createdAt',
        'DESC'
      );
    } catch (error) {
      console.error('Error fetching food logs:', error);
      throw error;
    }
  },

  // Get Today's Food Logs
  getTodayFoodLogs: async (userId) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      return await foodLogService.getUserFoodLogs(userId, today);
    } catch (error) {
      console.error('Error fetching today\'s food logs:', error);
      throw error;
    }
  },

  // Delete Food Log
  deleteFoodLog: async (documentId) => {
    try {
      return await databases.deleteDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.foodLogs,
        documentId
      );
    } catch (error) {
      console.error('Error deleting food log:', error);
      throw error;
    }
  }
};

// ============================================
// EXERCISE LOG SERVICE (UPDATED)
// ============================================
const exerciseLogService = {
  // Create Exercise Log
  createExerciseLog: async (userId, exerciseData) => {
    try {
      return await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.exerciseLogs,
        ID.unique(),
        {
          userId,
          ...exerciseData,
          date: exerciseData.date || new Date().toISOString(),
          createdAt: new Date().toISOString()
        }
      );
    } catch (error) {
      console.error('Error creating exercise log:', error);
      throw error;
    }
  },

  // Get Exercise Logs for a User
  getUserExerciseLogs: async (userId, date = null) => {
    try {
      let queries = [Query.equal('userId', userId)];
      if (date) {
        queries.push(Query.equal('date', date));
      }
      
      return await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.collections.exerciseLogs,
        queries,
        100,
        0,
        'createdAt',
        'DESC'
      );
    } catch (error) {
      console.error('Error fetching exercise logs:', error);
      throw error;
    }
  },

  // Get Today's Exercise Logs
  getTodayExerciseLogs: async (userId) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      return await exerciseLogService.getUserExerciseLogs(userId, today);
    } catch (error) {
      console.error('Error fetching today\'s exercise logs:', error);
      throw error;
    }
  }
};

// ============================================
// HEALTH METRICS SERVICE (UPDATED)
// ============================================
const healthMetricsService = {
  // Log Health Metric
  logHealthMetric: async (userId, metricData) => {
    try {
      return await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.healthMetrics,
        ID.unique(),
        {
          userId,
          ...metricData,
          date: metricData.date || new Date().toISOString(),
          recordedAt: new Date().toISOString()
        }
      );
    } catch (error) {
      console.error('Error logging health metric:', error);
      throw error;
    }
  },

  // Get User Health Metrics
  getUserHealthMetrics: async (userId, metricType = null, startDate = null, endDate = null) => {
    try {
      let queries = [Query.equal('userId', userId)];
      
      if (metricType) {
        queries.push(Query.equal('metricType', metricType));
      }
      
      if (startDate) {
        queries.push(Query.greaterThanEqual('date', startDate));
      }
      
      if (endDate) {
        queries.push(Query.lessThanEqual('date', endDate));
      }
      
      return await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.collections.healthMetrics,
        queries,
        100,
        0,
        'recordedAt',
        'DESC'
      );
    } catch (error) {
      console.error('Error fetching health metrics:', error);
      throw error;
    }
  }
};

// ============================================
// STORAGE SERVICE (UPDATED)
// ============================================
const storageService = {
  // Upload Food Image
  uploadFoodImage: async (file, userId) => {
    try {
      return await storage.createFile(
        appwriteConfig.buckets.foodImages,
        ID.unique(),
        file,
        [
          `read("user:${userId}")`,
          `write("user:${userId}")`
        ]
      );
    } catch (error) {
      console.error('Error uploading food image:', error);
      throw error;
    }
  },

  // Get File URL
  getFileUrl: (bucketId, fileId) => {
    try {
      return storage.getFileView(bucketId, fileId);
    } catch (error) {
      console.error('Error getting file URL:', error);
      throw error;
    }
  },

  // Delete File
  deleteFile: async (bucketId, fileId) => {
    try {
      return await storage.deleteFile(bucketId, fileId);
    } catch (error) {
      console.error('Error deleting file:', error);
      throw error;
    }
  },

  // Upload Profile Picture
  uploadProfilePicture: async (file, userId) => {
    try {
      return await storage.createFile(
        appwriteConfig.buckets.profilePictures,
        ID.unique(),
        file,
        [
          `read("user:${userId}")`,
          `write("user:${userId}")`
        ]
      );
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      throw error;
    }
  },

  // Get Profile Picture URL
  getProfilePictureUrl: (fileId) => {
    try {
      return storage.getFilePreview(
        appwriteConfig.buckets.profilePictures,
        fileId,
        200, // width
        200  // height
      );
    } catch (error) {
      console.error('Error getting profile picture URL:', error);
      throw error;
    }
  }
};

// ============================================
// OTHER SERVICES
// ============================================
const medicationService = {
  createMedication: async (userId, medicationData) => {
    try {
      return await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.medications,
        ID.unique(),
        {
          userId,
          ...medicationData,
          createdAt: new Date().toISOString()
        }
      );
    } catch (error) {
      console.error('Error creating medication:', error);
      throw error;
    }
  }
};

const waterLogService = {
  logWater: async (userId, amount) => {
    try {
      return await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.waterLogs,
        ID.unique(),
        {
          userId,
          amount,
          date: new Date().toISOString(),
          loggedAt: new Date().toISOString()
        }
      );
    } catch (error) {
      console.error('Error logging water:', error);
      throw error;
    }
  }
};

const goalService = {
  createGoal: async (userId, goalData) => {
    try {
      return await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.goals,
        ID.unique(),
        {
          userId,
          ...goalData,
          createdAt: new Date().toISOString(),
          progress: 0
        }
      );
    } catch (error) {
      console.error('Error creating goal:', error);
      throw error;
    }
  }
};

// ============================================
// AVATAR SERVICE
// ============================================
const avatarService = {
  // Get User Avatar
  getUserAvatar: (name, options = {}) => {
    try {
      return avatars.getInitials(
        name || 'User',
        200, // width
        200, // height
        options.backgroundColor || '#10B981',
        options.textColor || '#FFFFFF'
      );
    } catch (error) {
      console.error('Error generating avatar:', error);
      throw error;
    }
  },

  // Get Country Flag
  getCountryFlag: (countryCode) => {
    try {
      return avatars.getFlag(countryCode);
    } catch (error) {
      console.error('Error getting country flag:', error);
      throw error;
    }
  }
};

// ============================================
// REAL-TIME SUBSCRIPTION
// ============================================
const subscribeToCollection = (collectionId, callback, filters = []) => {
  try {
    const unsubscribe = client.subscribe(
      `databases.${appwriteConfig.databaseId}.collections.${collectionId}.documents`,
      callback
    );
    
    return unsubscribe;
  } catch (error) {
    console.error('Error subscribing to collection:', error);
    throw error;
  }
};

// ============================================
// TEST CONNECTION FUNCTION
// ============================================
const testConnection = async () => {
  try {
    console.log('🔌 Testing Appwrite connection...');
    console.log('📋 Endpoint:', appwriteConfig.endpoint);
    console.log('🏗️ Project ID:', appwriteConfig.projectId);
    console.log('🗄️ Database ID:', appwriteConfig.databaseId);
    
    // Test authentication
    const user = await authService.getCurrentUser();
    console.log('👤 User status:', user ? 'Logged in' : 'Not logged in');
    
    // Test database connection by listing collections
    const db = await databases.get(appwriteConfig.databaseId);
    console.log('✅ Database connection successful:', db.name);
    
    return { success: true, user, database: db.name };
  } catch (error) {
    console.error('❌ Connection test failed:', error);
    return { success: false, error: error.message };
  }
};

// ============================================
// EXPORT EVERYTHING
// ============================================
export {
  // Appwrite Client and Services
  client,
  account,
  databases,
  storage,
  functions,
  avatars,
  
  // Configuration
  appwriteConfig,
  
  // Core Services
  userProfileService,
  foodLogService,
  exerciseLogService,
  appointmentService, // ✅ This is now compatible with your appointments page
  healthMetricsService,
  storageService,
  authService,
  avatarService,
  
  // Additional Services
  medicationService,
  waterLogService,
  goalService,
  
  // Helper Functions
  subscribeToCollection,
  testConnection
};

// Default Export for Convenience
export default {
  // Constants
  DB_ID,
  USER_COLLECTION,
  
  // Appwrite Services
  client,
  account,
  databases,
  storage,
  functions,
  avatars,
  
  // Configuration
  appwriteConfig,
  
  // Service Modules
  userProfileService,
  foodLogService,
  exerciseLogService,
  appointmentService, // ✅ This is the key service for your appointments page
  healthMetricsService,
  storageService,
  authService,
  avatarService,
  
  // Additional Services
  medicationService,
  waterLogService,
  goalService,
  
  // Helper Functions
  subscribeToCollection,
  testConnection
};

// import { Client, Account, Databases, Storage, Functions, Avatars } from 'appwrite';

// export const DB_ID = "695ce9530028d7a3c453";
// export const USER_COLLECTION = "user_profiles";

// // Appwrite Configuration
// const appwriteConfig = {
//   // Your Appwrite Cloud Endpoint
//   endpoint: process.env.REACT_APP_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1',
  
//   // Your Project ID from Appwrite Console
//   projectId: process.env.REACT_APP_APPWRITE_PROJECT_ID || '695ce69f0003628ff7f0',
  
//   // Database ID
//   databaseId: '695ce9530028d7a3c453',
  
//   // Collection IDs (as per your setup)
//   collections: {
//     userProfiles: 'user_profiles',
//     foodLogs: 'food_logs',
//     exerciseLogs: 'exercise_logs',
//     appointments: 'appointments',
//     medications: 'medications',
//     healthMetrics: 'health_metrics',
//     waterLogs: 'water_logs',
//     sleepLogs: 'sleep_logs',
//     goals: 'goals',
//     reminders: 'reminders'
//   },
  
//   // Storage Bucket IDs
//   buckets: {
//     foodImages: 'food_images',
//     profilePictures: 'profile_pictures',
//     healthDocuments: 'health_documents'
//   },
  
//   // Function IDs (for future use)
//   functions: {
//     dietPlanGenerator: 'diet_plan_generator',
//     calorieCalculator: 'calorie_calculator',
//     healthReport: 'health_report',
//     appointmentReminder: 'appointment_reminder'
//   }
// };

// // Initialize the Appwrite Client
// const client = new Client();

// client
//   .setEndpoint(appwriteConfig.endpoint)
//   .setProject(appwriteConfig.projectId);

// // Initialize Services
// const account = new Account(client);
// const databases = new Databases(client);
// const storage = new Storage(client);
// const functions = new Functions(client);
// const avatars = new Avatars(client);

// // Helper Functions for Database Operations

// // User Profile Operations
// const userProfileService = {
//   // Create or Update User Profile
//   createUserProfile: async (userId, profileData) => {
//     try {
//       return await databases.createDocument(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.userProfiles,
//         'unique()', // Auto-generated document ID
//         {
//           userId,
//           ...profileData,
//           createdAt: new Date().toISOString(),
//           updatedAt: new Date().toISOString()
//         }
//       );
//     } catch (error) {
//       console.error('Error creating user profile:', error);
//       throw error;
//     }
//   },

//   // Get User Profile by User ID
//   getUserProfile: async (userId) => {
//     try {
//       const response = await databases.listDocuments(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.userProfiles,
//         [`userId=${userId}`]
//       );
//       return response.documents[0] || null;
//     } catch (error) {
//       console.error('Error fetching user profile:', error);
//       throw error;
//     }
//   },

//   // Update User Profile
//   updateUserProfile: async (documentId, profileData) => {
//     try {
//       return await databases.updateDocument(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.userProfiles,
//         documentId,
//         {
//           ...profileData,
//           updatedAt: new Date().toISOString()
//         }
//       );
//     } catch (error) {
//       console.error('Error updating user profile:', error);
//       throw error;
//     }
//   },

//   // Delete User Profile
//   deleteUserProfile: async (documentId) => {
//     try {
//       return await databases.deleteDocument(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.userProfiles,
//         documentId
//       );
//     } catch (error) {
//       console.error('Error deleting user profile:', error);
//       throw error;
//     }
//   }
// };

// // Food Log Operations
// const foodLogService = {
//   // Create Food Log
//   createFoodLog: async (userId, foodData) => {
//     try {
//       return await databases.createDocument(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.foodLogs,
//         'unique()',
//         {
//           userId,
//           ...foodData,
//           date: foodData.date || new Date().toISOString(),
//           createdAt: new Date().toISOString()
//         }
//       );
//     } catch (error) {
//       console.error('Error creating food log:', error);
//       throw error;
//     }
//   },

//   // Get Food Logs for a User
//   getUserFoodLogs: async (userId, date = null) => {
//     try {
//       let queries = [`userId=${userId}`];
//       if (date) {
//         queries.push(`date=${date}`);
//       }
      
//       return await databases.listDocuments(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.foodLogs,
//         queries,
//         100, // Limit
//         0, // Offset
//         'createdAt', // Order attribute
//         'DESC' // Order direction
//       );
//     } catch (error) {
//       console.error('Error fetching food logs:', error);
//       throw error;
//     }
//   },

//   // Get Today's Food Logs
//   getTodayFoodLogs: async (userId) => {
//     try {
//       const today = new Date().toISOString().split('T')[0];
//       return await foodLogService.getUserFoodLogs(userId, today);
//     } catch (error) {
//       console.error('Error fetching today\'s food logs:', error);
//       throw error;
//     }
//   },

//   // Delete Food Log
//   deleteFoodLog: async (documentId) => {
//     try {
//       return await databases.deleteDocument(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.foodLogs,
//         documentId
//       );
//     } catch (error) {
//       console.error('Error deleting food log:', error);
//       throw error;
//     }
//   }
// };

// // Exercise Log Operations
// const exerciseLogService = {
//   // Create Exercise Log
//   createExerciseLog: async (userId, exerciseData) => {
//     try {
//       return await databases.createDocument(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.exerciseLogs,
//         'unique()',
//         {
//           userId,
//           ...exerciseData,
//           date: exerciseData.date || new Date().toISOString(),
//           createdAt: new Date().toISOString()
//         }
//       );
//     } catch (error) {
//       console.error('Error creating exercise log:', error);
//       throw error;
//     }
//   },

//   // Get Exercise Logs for a User
//   getUserExerciseLogs: async (userId, date = null) => {
//     try {
//       let queries = [`userId=${userId}`];
//       if (date) {
//         queries.push(`date=${date}`);
//       }
      
//       return await databases.listDocuments(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.exerciseLogs,
//         queries,
//         100,
//         0,
//         'createdAt',
//         'DESC'
//       );
//     } catch (error) {
//       console.error('Error fetching exercise logs:', error);
//       throw error;
//     }
//   },

//   // Get Today's Exercise Logs
//   getTodayExerciseLogs: async (userId) => {
//     try {
//       const today = new Date().toISOString().split('T')[0];
//       return await exerciseLogService.getUserExerciseLogs(userId, today);
//     } catch (error) {
//       console.error('Error fetching today\'s exercise logs:', error);
//       throw error;
//     }
//   }
// };

// // Appointment Operations
// const appointmentService = {
//   // Create Appointment
//   createAppointment: async (userId, appointmentData) => {
//     try {
//       return await databases.createDocument(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.appointments,
//         'unique()',
//         {
//           userId,
//           ...appointmentData,
//           createdAt: new Date().toISOString()
//         }
//       );
//     } catch (error) {
//       console.error('Error creating appointment:', error);
//       throw error;
//     }
//   },

//   // Get User Appointments
//   getUserAppointments: async (userId, upcomingOnly = true) => {
//     try {
//       let queries = [`userId=${userId}`];
      
//       if (upcomingOnly) {
//         const today = new Date().toISOString();
//         queries.push(`date>=${today}`);
//       }
      
//       return await databases.listDocuments(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.appointments,
//         queries,
//         50,
//         0,
//         'date',
//         'ASC'
//       );
//     } catch (error) {
//       console.error('Error fetching appointments:', error);
//       throw error;
//     }
//   },

//   // Update Appointment
//   updateAppointment: async (documentId, appointmentData) => {
//     try {
//       return await databases.updateDocument(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.appointments,
//         documentId,
//         appointmentData
//       );
//     } catch (error) {
//       console.error('Error updating appointment:', error);
//       throw error;
//     }
//   },

//   // Delete Appointment
//   deleteAppointment: async (documentId) => {
//     try {
//       return await databases.deleteDocument(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.appointments,
//         documentId
//       );
//     } catch (error) {
//       console.error('Error deleting appointment:', error);
//       throw error;
//     }
//   }
// };

// // Health Metrics Operations
// const healthMetricsService = {
//   // Log Health Metric
//   logHealthMetric: async (userId, metricData) => {
//     try {
//       return await databases.createDocument(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.healthMetrics,
//         'unique()',
//         {
//           userId,
//           ...metricData,
//           date: metricData.date || new Date().toISOString(),
//           recordedAt: new Date().toISOString()
//         }
//       );
//     } catch (error) {
//       console.error('Error logging health metric:', error);
//       throw error;
//     }
//   },

//   // Get User Health Metrics
//   getUserHealthMetrics: async (userId, metricType = null, startDate = null, endDate = null) => {
//     try {
//       let queries = [`userId=${userId}`];
      
//       if (metricType) {
//         queries.push(`metricType=${metricType}`);
//       }
      
//       if (startDate) {
//         queries.push(`date>=${startDate}`);
//       }
      
//       if (endDate) {
//         queries.push(`date<=${endDate}`);
//       }
      
//       return await databases.listDocuments(
//         appwriteConfig.databaseId,
//         appwriteConfig.collections.healthMetrics,
//         queries,
//         100,
//         0,
//         'recordedAt',
//         'DESC'
//       );
//     } catch (error) {
//       console.error('Error fetching health metrics:', error);
//       throw error;
//     }
//   }
// };

// // Storage Operations
// const storageService = {
//   // Upload Food Image
//   uploadFoodImage: async (file, userId) => {
//     try {
//       return await storage.createFile(
//         appwriteConfig.buckets.foodImages,
//         'unique()',
//         file,
//         [
//           `read("user:${userId}")`,
//           `write("user:${userId}")`
//         ]
//       );
//     } catch (error) {
//       console.error('Error uploading food image:', error);
//       throw error;
//     }
//   },

//   // Get File URL
//   getFileUrl: (bucketId, fileId) => {
//     try {
//       return storage.getFileView(bucketId, fileId);
//     } catch (error) {
//       console.error('Error getting file URL:', error);
//       throw error;
//     }
//   },

//   // Delete File
//   deleteFile: async (bucketId, fileId) => {
//     try {
//       return await storage.deleteFile(bucketId, fileId);
//     } catch (error) {
//       console.error('Error deleting file:', error);
//       throw error;
//     }
//   },

//   // Upload Profile Picture
//   uploadProfilePicture: async (file, userId) => {
//     try {
//       return await storage.createFile(
//         appwriteConfig.buckets.profilePictures,
//         'unique()',
//         file,
//         [
//           `read("user:${userId}")`,
//           `write("user:${userId}")`
//         ]
//       );
//     } catch (error) {
//       console.error('Error uploading profile picture:', error);
//       throw error;
//     }
//   },

//   // Get Profile Picture URL
//   getProfilePictureUrl: (fileId) => {
//     try {
//       return storage.getFilePreview(
//         appwriteConfig.buckets.profilePictures,
//         fileId,
//         200, // width
//         200  // height
//       );
//     } catch (error) {
//       console.error('Error getting profile picture URL:', error);
//       throw error;
//     }
//   }
// };

// // Authentication Helper Functions
// const authService = {
//   // Register New User
//   registerUser: async (email, password, name) => {
//     try {
//       // Create user account in Appwrite Auth
//       const user = await account.create(
//         'unique()', // User ID - auto-generated
//         email,
//         password,
//         name
//       );
      
//       // Create session for immediate login
//       await account.createEmailPasswordSession(email, password);
      
//       return user;
//     } catch (error) {
//       console.error('Error registering user:', error);
//       throw error;
//     }
//   },

//   // Login User
//   loginUser: async (email, password) => {
//     try {
//       // Create session
//       const session = await account.createEmailPasswordSession(email, password);
      
//       // Get user data
//       const user = await account.get();
      
//       return { user, session };
//     } catch (error) {
//       console.error('Error logging in:', error);
//       throw error;
//     }
//   },

//   // Logout User
//   logoutUser: async () => {
//     try {
//       return await account.deleteSession('current');
//     } catch (error) {
//       console.error('Error logging out:', error);
//       throw error;
//     }
//   },

//   // Get Current User
//   getCurrentUser: async () => {
//     try {
//       return await account.get();
//     } catch (error) {
//       console.error('Error getting current user:', error);
//       return null;
//     }
//   },

//   // Check if User is Logged In
//   isLoggedIn: async () => {
//     try {
//       await account.get();
//       return true;
//     } catch (error) {
//       return false;
//     }
//   },

//   // Update User Account
//   updateUserAccount: async (name, email, password) => {
//     try {
//       const updates = {};
//       if (name) updates.name = name;
//       if (email) updates.email = email;
//       if (password) updates.password = password;
      
//       return await account.updateName(name);
//     } catch (error) {
//       console.error('Error updating user account:', error);
//       throw error;
//     }
//   },

//   // Delete User Account
//   deleteUserAccount: async () => {
//     try {
//       return await account.delete();
//     } catch (error) {
//       console.error('Error deleting user account:', error);
//       throw error;
//     }
//   },

//   // Request Password Reset
//   requestPasswordReset: async (email, url) => {
//     try {
//       return await account.createRecovery(email, url);
//     } catch (error) {
//       console.error('Error requesting password reset:', error);
//       throw error;
//     }
//   },

//   // Confirm Password Reset
//   confirmPasswordReset: async (userId, secret, password, confirmPassword) => {
//     try {
//       return await account.updateRecovery(userId, secret, password, confirmPassword);
//     } catch (error) {
//       console.error('Error confirming password reset:', error);
//       throw error;
//     }
//   }
// };

// // Avatar Service
// const avatarService = {
//   // Get User Avatar
//   getUserAvatar: (name, options = {}) => {
//     try {
//       return avatars.getInitials(
//         name || 'User',
//         200, // width
//         200, // height
//         options.backgroundColor || '#10B981',
//         options.textColor || '#FFFFFF'
//       );
//     } catch (error) {
//       console.error('Error generating avatar:', error);
//       throw error;
//     }
//   },

//   // Get Country Flag
//   getCountryFlag: (countryCode) => {
//     try {
//       return avatars.getFlag(countryCode);
//     } catch (error) {
//       console.error('Error getting country flag:', error);
//       throw error;
//     }
//   }
// };

// // Real-time Subscription Helper
// const subscribeToCollection = (collectionId, callback, filters = []) => {
//   const unsubscribe = client.subscribe(
//     `databases.${appwriteConfig.databaseId}.collections.${collectionId}.documents`,
//     callback
//   );
  
//   return unsubscribe;
// };

// // Export everything
// export {
//   // Appwrite Client and Services
//   client,
//   account,
//   databases,
//   storage,
//   functions,
//   avatars,
  
//   // Configuration
//   appwriteConfig,
  
//   // Service Modules
//   userProfileService,
//   foodLogService,
//   exerciseLogService,
//   appointmentService,
//   healthMetricsService,
//   storageService,
//   authService,
//   avatarService,
  
//   // Helper Functions
//   subscribeToCollection
// };

// // Default Export for Convenience
// export default {
//   DB_ID,
//   USER_COLLECTION,
//   client,
//   account,
//   databases,
//   storage,
//   functions,
//   avatars,
//   appwriteConfig,
//   userProfileService,
//   foodLogService,
//   exerciseLogService,
//   appointmentService,
//   healthMetricsService,
//   storageService,
//   authService,
//   avatarService,
//   subscribeToCollection
// };