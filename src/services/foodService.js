import { databases, ID, DB_ID, USER_COLLECTION_ID } from "../appwrite/config";

// Save daily food entry
export const saveFoodEntry = async (userId, foodName, calories, imageUrl, date) => {
  return await databases.createDocument(
    DB_ID,
    "food_logs", // create a separate collection for food entries
    ID.unique(),
    {
      userId,
      foodName,
      calories,
      imageUrl,
      date
    }
  );
};

// Fetch food entries for a user
export const getFoodEntries = async (userId) => {
  const result = await databases.listDocuments(
    DB_ID,
    "food_logs",
    [`userId=${userId}`]
  );
  return result.documents;
};
