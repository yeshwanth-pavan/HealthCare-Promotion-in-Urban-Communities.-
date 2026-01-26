import { databases, ID, DB_ID } from "../appwrite/config";

// Fetch combined report data
export const getHealthReport = async (userId) => {
  const foodEntries = await databases.listDocuments(DB_ID, "food_entries", [`userId=${userId}`]);
  const exerciseEntries = await databases.listDocuments(DB_ID, "exercise_entries", [`userId=${userId}`]);

  return {
    food: foodEntries.documents,
    exercise: exerciseEntries.documents
  };
};
