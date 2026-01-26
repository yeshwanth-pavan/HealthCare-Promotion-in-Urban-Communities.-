// // frontend/src/services/userService.js
// import { databases, Query, ID } from '../appwrite/config';

// // Database and Collection IDs
// const DATABASE_ID = '695ce9530028d7a3c453'; // Your database ID
// const USER_COLLECTION = 'user_profiles'; // Your collection ID

// export const userService = {
//   // ============================================
//   // CREATE USER PROFILE
//   // ============================================
  
//   /**
//    * Create a new user profile
//    */
//   async createUserProfile(userId, profileData) {
//     try {
//       console.log('Creating user profile for:', userId);
      
//       const document = await databases.createDocument(
//         DATABASE_ID,
//         USER_COLLECTION,
//         ID.unique(), // Auto-generate document ID
//         {
//           userId: userId,
//           email: profileData.email || '',
//           name: profileData.name || '',
//           age: profileData.age || null,
//           gender: profileData.gender || '',
//           height: profileData.height || null,
//           weight: profileData.weight || null,
//           medicalConditions: profileData.medicalConditions || '',
//           allergies: profileData.allergies || '',
//           dietaryPreferences: profileData.dietaryPreferences || '',
//           physicalActivityLevel: profileData.physicalActivityLevel || 'moderate',
//           healthGoals: profileData.healthGoals || '',
//           contactInfo: profileData.contactInfo || '',
//           createdAt: new Date().toISOString(),
//           updatedAt: new Date().toISOString()
//         }
//       );
      
//       console.log('✅ User profile created:', document.$id);
//       return { success: true, profile: document };
      
//     } catch (error) {
//       console.error('❌ Error creating user profile:', error);
//       return { success: false, error: error.message };
//     }
//   },

//   // ============================================
//   // GET USER PROFILE
//   // ============================================
  
//   /**
//    * Get user profile by user ID
//    */
//   async getUserProfile(userId) {
//     try {
//       console.log('Getting profile for user:', userId);
      
//       const response = await databases.listDocuments(
//         DATABASE_ID,
//         USER_COLLECTION,
//         [Query.equal('userId', userId)], // Find by userId
//         1 // Limit to 1 result
//       );
      
//       if (response.documents.length > 0) {
//         console.log('✅ Profile found');
//         return { success: true, profile: response.documents[0] };
//       } else {
//         console.log('❌ No profile found');
//         return { success: false, error: 'Profile not found' };
//       }
      
//     } catch (error) {
//       console.error('❌ Error getting user profile:', error);
//       return { success: false, error: error.message };
//     }
//   },

//   // ============================================
//   // UPDATE USER PROFILE
//   // ============================================
  
//   /**
//    * Update user profile
//    */
//   async updateUserProfile(documentId, updates) {
//     try {
//       console.log('Updating profile:', documentId);
      
//       const updatedProfile = await databases.updateDocument(
//         DATABASE_ID,
//         USER_COLLECTION,
//         documentId,
//         {
//           ...updates,
//           updatedAt: new Date().toISOString()
//         }
//       );
      
//       console.log('✅ Profile updated');
//       return { success: true, profile: updatedProfile };
      
//     } catch (error) {
//       console.error('❌ Error updating user profile:', error);
//       return { success: false, error: error.message };
//     }
//   },

//   // ============================================
//   // DELETE USER PROFILE
//   // ============================================
  
//   /**
//    * Delete user profile
//    */
//   async deleteUserProfile(documentId) {
//     try {
//       console.log('Deleting profile:', documentId);
      
//       await databases.deleteDocument(
//         DATABASE_ID,
//         USER_COLLECTION,
//         documentId
//       );
      
//       console.log('✅ Profile deleted');
//       return { success: true };
      
//     } catch (error) {
//       console.error('❌ Error deleting user profile:', error);
//       return { success: false, error: error.message };
//     }
//   },

//   // ============================================
//   // GET OR CREATE PROFILE
//   // ============================================
  
//   /**
//    * Get existing profile or create new one
//    */
//   async getOrCreateProfile(userId, initialData = {}) {
//     try {
//       // Try to get existing profile
//       const existing = await this.getUserProfile(userId);
      
//       if (existing.success) {
//         return existing;
//       }
      
//       // If not found, create new profile
//       return await this.createUserProfile(userId, initialData);
      
//     } catch (error) {
//       console.error('❌ Error in getOrCreateProfile:', error);
//       return { success: false, error: error.message };
//     }
//   },

//   // ============================================
//   // CALCULATE BMI
//   // ============================================
  
//   /**
//    * Calculate BMI from height and weight
//    */
//   calculateBMI(height, weight) {
//     if (!height || !weight || height <= 0 || weight <= 0) {
//       return null;
//     }
    
//     const heightInMeters = height / 100; // Convert cm to meters
//     const bmi = weight / (heightInMeters * heightInMeters);
    
//     // Determine BMI category
//     let category = '';
//     if (bmi < 18.5) category = 'Underweight';
//     else if (bmi < 25) category = 'Normal';
//     else if (bmi < 30) category = 'Overweight';
//     else category = 'Obese';
    
//     return {
//       bmi: bmi.toFixed(1),
//       category: category,
//       healthyRange: '18.5 - 24.9'
//     };
//   },

//   // ============================================
//   // GET USER BY EMAIL
//   // ============================================
  
//   /**
//    * Find user by email
//    */
//   async getUserByEmail(email) {
//     try {
//       console.log('Finding user by email:', email);
      
//       const response = await databases.listDocuments(
//         DATABASE_ID,
//         USER_COLLECTION,
//         [Query.equal('email', email)],
//         1
//       );
      
//       if (response.documents.length > 0) {
//         return { success: true, profile: response.documents[0] };
//       } else {
//         return { success: false, error: 'User not found' };
//       }
      
//     } catch (error) {
//       console.error('❌ Error finding user by email:', error);
//       return { success: false, error: error.message };
//     }
//   },

//   // ============================================
//   // SEARCH USERS
//   // ============================================
  
//   /**
//    * Search users by name
//    */
//   async searchUsers(searchTerm, limit = 10) {
//     try {
//       console.log('Searching users for:', searchTerm);
      
//       const response = await databases.listDocuments(
//         DATABASE_ID,
//         USER_COLLECTION,
//         [], // Add search query if needed
//         limit
//       );
      
//       // Filter by search term (Appwrite doesn't support text search natively)
//       const filtered = response.documents.filter(doc => 
//         doc.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//         doc.email?.toLowerCase().includes(searchTerm.toLowerCase())
//       );
      
//       return { 
//         success: true, 
//         users: filtered,
//         total: filtered.length 
//       };
      
//     } catch (error) {
//       console.error('❌ Error searching users:', error);
//       return { success: false, error: error.message };
//     }
//   },

//   // ============================================
//   // GET ALL USERS (Admin only)
//   // ============================================
  
//   /**
//    * Get all users (use with caution)
//    */
//   async getAllUsers(limit = 100) {
//     try {
//       console.log('Getting all users');
      
//       const response = await databases.listDocuments(
//         DATABASE_ID,
//         USER_COLLECTION,
//         [],
//         limit
//       );
      
//       return { 
//         success: true, 
//         users: response.documents,
//         total: response.total 
//       };
      
//     } catch (error) {
//       console.error('❌ Error getting all users:', error);
//       return { success: false, error: error.message };
//     }
//   },

//   // ============================================
//   // UPDATE SPECIFIC FIELDS
//   // ============================================
  
//   /**
//    * Update user health metrics
//    */
//   async updateHealthMetrics(documentId, metrics) {
//     return this.updateUserProfile(documentId, {
//       height: metrics.height,
//       weight: metrics.weight,
//       medicalConditions: metrics.medicalConditions,
//       allergies: metrics.allergies
//     });
//   },

//   /**
//    * Update user preferences
//    */
//   async updatePreferences(documentId, preferences) {
//     return this.updateUserProfile(documentId, {
//       dietaryPreferences: preferences.dietaryPreferences,
//       physicalActivityLevel: preferences.physicalActivityLevel,
//       healthGoals: preferences.healthGoals
//     });
//   },

//   /**
//    * Update user contact info
//    */
//   async updateContactInfo(documentId, contactInfo) {
//     return this.updateUserProfile(documentId, {
//       contactInfo: contactInfo
//     });
//   },

//   // ============================================
//   // VALIDATION HELPERS
//   // ============================================
  
//   /**
//    * Validate profile data
//    */
//   validateProfileData(data) {
//     const errors = [];
    
//     if (data.age && (data.age < 0 || data.age > 150)) {
//       errors.push('Age must be between 0 and 150');
//     }
    
//     if (data.height && (data.height < 50 || data.height > 250)) {
//       errors.push('Height must be between 50cm and 250cm');
//     }
    
//     if (data.weight && (data.weight < 20 || data.weight > 300)) {
//       errors.push('Weight must be between 20kg and 300kg');
//     }
    
//     if (data.email && !this.validateEmail(data.email)) {
//       errors.push('Invalid email format');
//     }
    
//     return {
//       isValid: errors.length === 0,
//       errors: errors
//     };
//   },

//   /**
//    * Validate email format
//    */
//   validateEmail(email) {
//     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//     return emailRegex.test(email);
//   },

//   // ============================================
//   // TEST FUNCTION
//   // ============================================
  
//   /**
//    * Test user service connection
//    */
//   async testConnection() {
//     try {
//       console.log('🧪 Testing user service connection...');
      
//       // Try to list documents
//       const response = await databases.listDocuments(
//         DATABASE_ID,
//         USER_COLLECTION,
//         [],
//         1
//       );
      
//       console.log('✅ User service is working');
//       return { 
//         success: true, 
//         message: 'User service connected successfully',
//         count: response.total 
//       };
      
//     } catch (error) {
//       console.error('❌ User service test failed:', error);
//       return { 
//         success: false, 
//         error: error.message || 'User service connection failed' 
//       };
//     }
//   }
// };

// export default userService;