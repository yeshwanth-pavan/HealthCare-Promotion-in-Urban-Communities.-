import { databases, ID, DB_ID } from "../appwrite/config";

// Save exercise entry
export const saveExerciseEntry = async (userId, type, duration, caloriesBurned, date) => {
  return await databases.createDocument(
    DB_ID,
    "exercise_logs",
    ID.unique(),
    {
      userId,
      type,
      duration,
      caloriesBurned,
      date
    }
  );
};

// Fetch exercise entries for a user
export const getExerciseEntries = async (userId) => {
  const result = await databases.listDocuments(
    DB_ID,
    "exercise_logs",
    [`userId=${userId}`]
  );
  return result.documents;
};
