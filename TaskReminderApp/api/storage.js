import AsyncStorage from "@react-native-async-storage/async-storage";

const TASKS_KEY = "TASKS_V1";

// Loads the saved tasks from AsyncStorage.
export async function loadTasks() {
  try {
    const raw = await AsyncStorage.getItem(TASKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn("loadTasks error", e);
    return [];
  }
}

// Saves the task list to AsyncStorage.
export async function saveTasks(tasks) {
  try {
    await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  } catch (e) {
    console.warn("saveTasks error", e);
  }
}
