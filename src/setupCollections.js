import { Client, Databases, ID } from 'appwrite';

const client = new Client()
  .setEndpoint('https://cloud.appwrite.io/v1')
  .setProject('your-project-id-here');

const databases = new Databases(client);

const createCollections = async () => {
  try {
    // 1. Create Database
    const database = await databases.create(
      'health_db',
      'Health Database'
    );
    console.log('Database created:', database.$id);

    // 2. Create Collections
    const collections = [
      {
        id: 'user_profiles',
        name: 'User Profiles',
        permissions: [
          'read("user")',
          'write("user")',
          'update("user")',
          'delete("user")'
        ],
        attributes: [
          { key: 'userId', type: 'string', size: 255, required: true },
          { key: 'name', type: 'string', size: 255, required: true },
          { key: 'email', type: 'string', size: 255, required: true },
          { key: 'age', type: 'integer', required: false },
          { key: 'dob', type: 'string', size: 255, required: false },
          { key: 'gender', type: 'string', size: 50, required: false },
          { key: 'height', type: 'integer', required: false },
          { key: 'weight', type: 'integer', required: false },
          { key: 'medicalConditions', type: 'string', size: 1000, required: false },
          { key: 'allergies', type: 'string', size: 1000, required: false },
          { key: 'dietaryPreferences', type: 'string', size: 500, required: false },
          { key: 'physicalActivityLevel', type: 'string', size: 100, required: false },
          { key: 'healthGoals', type: 'string', size: 1000, required: false },
          { key: 'contactInfo', type: 'string', size: 500, required: false },
          { key: 'bloodType', type: 'string', size: 10, required: false },
          { key: 'createdAt', type: 'datetime', required: true },
          { key: 'updatedAt', type: 'datetime', required: true }
        ]
      },
      {
        id: 'food_logs',
        name: 'Food Logs',
        permissions: [
          'read("user")',
          'write("user")',
          'update("user")',
          'delete("user")'
        ],
        attributes: [
          { key: 'userId', type: 'string', size: 255, required: true },
          { key: 'foodName', type: 'string', size: 255, required: true },
          { key: 'calories', type: 'integer', required: true },
          { key: 'protein', type: 'float', required: false },
          { key: 'carbs', type: 'float', required: false },
          { key: 'fat', type: 'float', required: false },
          { key: 'mealType', type: 'string', size: 50, required: false },
          { key: 'portionSize', type: 'string', size: 100, required: false },
          { key: 'imageId', type: 'string', size: 255, required: false },
          { key: 'notes', type: 'string', size: 500, required: false },
          { key: 'date', type: 'datetime', required: true },
          { key: 'createdAt', type: 'datetime', required: true }
        ]
      },
      {
        id: 'exercise_logs',
        name: 'Exercise Logs',
        permissions: [
          'read("user")',
          'write("user")',
          'update("user")',
          'delete("user")'
        ],
        attributes: [
          { key: 'userId', type: 'string', size: 255, required: true },
          { key: 'activity', type: 'string', size: 255, required: true },
          { key: 'duration', type: 'integer', required: true },
          { key: 'caloriesBurned', type: 'integer', required: true },
          { key: 'intensity', type: 'string', size: 50, required: false },
          { key: 'distance', type: 'float', required: false },
          { key: 'heartRate', type: 'integer', required: false },
          { key: 'notes', type: 'string', size: 500, required: false },
          { key: 'date', type: 'datetime', required: true },
          { key: 'createdAt', type: 'datetime', required: true }
        ]
      },
      {
        id: 'appointments',
        name: 'Appointments',
        permissions: [
          'read("user")',
          'write("user")',
          'update("user")',
          'delete("user")'
        ],
        attributes: [
          { key: 'userId', type: 'string', size: 255, required: true },
          { key: 'doctorName', type: 'string', size: 255, required: true },
          { key: 'appointmentType', type: 'string', size: 100, required: false },
          { key: 'date', type: 'datetime', required: true },
          { key: 'location', type: 'string', size: 500, required: false },
          { key: 'notes', type: 'string', size: 1000, required: false },
          { key: 'reminder', type: 'boolean', required: false, default: true },
          { key: 'status', type: 'string', size: 50, required: false, default: 'scheduled' },
          { key: 'createdAt', type: 'datetime', required: true }
        ]
      },
      {
        id: 'health_metrics',
        name: 'Health Metrics',
        permissions: [
          'read("user")',
          'write("user")',
          'update("user")',
          'delete("user")'
        ],
        attributes: [
          { key: 'userId', type: 'string', size: 255, required: true },
          { key: 'metricType', type: 'string', size: 100, required: true },
          { key: 'value', type: 'float', required: true },
          { key: 'unit', type: 'string', size: 50, required: false },
          { key: 'notes', type: 'string', size: 500, required: false },
          { key: 'date', type: 'datetime', required: true },
          { key: 'recordedAt', type: 'datetime', required: true }
        ]
      }
    ];

    for (const collection of collections) {
      try {
        await databases.createCollection(
          'health_db',
          collection.id,
          collection.name,
          collection.permissions
        );
        
        console.log(`Collection ${collection.id} created`);
        
        // Add attributes
        for (const attr of collection.attributes) {
          await databases.createStringAttribute(
            'health_db',
            collection.id,
            attr.key,
            attr.size,
            attr.required,
            attr.default,
            attr.array || false
          );
          console.log(`  - Added attribute: ${attr.key}`);
        }
      } catch (err) {
        console.error(`Error creating collection ${collection.id}:`, err.message);
      }
    }

    console.log('All collections created successfully!');
  } catch (error) {
    console.error('Setup error:', error);
  }
};

createCollections();