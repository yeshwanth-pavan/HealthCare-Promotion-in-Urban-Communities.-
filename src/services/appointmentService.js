// frontend/src/services/appointmentService.js
import { databases, ID, Query } from '../appwrite/config';

export const appointmentService = {
  // CREATE new appointment
  async createAppointment(userId, appointmentData) {
    try {
      console.log('Creating appointment for user:', userId, 'Data:', appointmentData);
      
      const document = await databases.createDocument(
        '695ce9530028d7a3c453',
        'appointments',
        ID.unique(),
        {
          userId,
          doctorName: appointmentData.doctorName,
          appointmentType: appointmentData.appointmentType,
          date: appointmentData.date,
          location: appointmentData.location || '',
          notes: appointmentData.notes || '',
          reminder: appointmentData.reminder !== undefined ? appointmentData.reminder : true,
          reminderTime: appointmentData.reminderTime || '30',
          status: appointmentData.status || 'scheduled',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      );
      
      console.log('Appointment created successfully:', document.$id);
      return { 
        success: true, 
        data: document,
        message: 'Appointment created successfully!' 
      };
    } catch (error) {
      return { 
        success: false, 
        error: error.message || 'Failed to create appointment',
        details: error 
      };
    }
  },

  // GET all user appointments
  async getUserAppointments(userId, includePast = true) {
    try {
      console.log('Fetching appointments for user:', userId);
      
      let queries = [Query.equal('userId', userId)];
      
      if (!includePast) {
        const now = new Date().toISOString();
        queries.push(Query.greaterThanEqual('date', now));
      }
      
      const response = await databases.listDocuments(
        '695ce9530028d7a3c453',
        'appointments',
        queries,
        1000, // Limit - increase if needed
        0,    // Offset
        undefined, // Search
        undefined, // Cursor
        [Query.orderAsc('date')] // Order
      );
      
      return { 
        success: true, 
        documents: response.documents,
        total: response.total 
      };
    } catch (error) {
      return { 
        success: false, 
        error: error.message || 'Failed to fetch appointments',
        documents: [] 
      };
    }
  },

  // UPDATE appointment
  async updateAppointment(appointmentId, updates) {
    try {
      console.log('Updating appointment:', appointmentId, 'Updates:', updates);
      
      const updatedData = {
        ...updates,
        updatedAt: new Date().toISOString()
      };
      
      const document = await databases.updateDocument(
        '695ce9530028d7a3c453',
        'appointments',
        appointmentId,
        updatedData
      );
      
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
      console.log('Deleting appointment:', appointmentId);
      
      await databases.deleteDocument(
        '695ce9530028d7a3c453',
        'appointments',
        appointmentId
      );
      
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

  // GET upcoming appointments
  async getUpcomingAppointments(userId, limit = 3) {
    try {
      const now = new Date().toISOString();
      
      const response = await databases.listDocuments(
        '695ce9530028d7a3c453',
        'appointments',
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
  },

  // GET appointment by ID
  async getAppointmentById(appointmentId) {
    try {
      const document = await databases.getDocument(
        '695ce9530028d7a3c453',
        'appointments',
        appointmentId
      );
      
      return { success: true, data: document };
    } catch (error) {
      console.error('Get appointment by ID error:', error);
      return { success: false, error: error.message };
    }
  },

  // BULK delete appointments
  async bulkDeleteAppointments(appointmentIds) {
    try {
      const promises = appointmentIds.map(id => 
        this.deleteAppointment(id)
      );
      
      const results = await Promise.all(promises);
      const failed = results.filter(r => !r.success);
      
      if (failed.length > 0) {
        return { 
          success: false, 
          error: `${failed.length} appointments failed to delete` 
        };
      }
      
      return { 
        success: true, 
        message: 'All appointments deleted successfully!' 
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
};