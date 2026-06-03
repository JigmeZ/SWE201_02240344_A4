import axios from "axios";

// Reads the backend URL from the Expo public environment variable.
function getBackendUrl() {
  const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL || "";
  if (!backendUrl) {
    throw new Error("Missing EXPO_PUBLIC_BACKEND_URL");
  }
  return backendUrl;
}

// Registers the push token for a simple user id on the backend.
export async function registerToken(userId, pushToken) {
  const baseUrl = getBackendUrl();
  const response = await axios.post(`${baseUrl}/register-token`, {
    userId,
    pushToken,
  });
  return response.data;
}

// Creates a task on the backend for server-side scheduling.
export async function createTask(task) {
  const baseUrl = getBackendUrl();
  const response = await axios.post(`${baseUrl}/tasks`, task, {
    headers: { "Content-Type": "application/json" },
  });
  return response.data;
}

// Sends a remote notification through the backend for manual testing.
export async function sendNotification(apiKey, payload) {
  const baseUrl = getBackendUrl();
  const response = await axios.post(`${baseUrl}/send-notification`, payload, {
    headers: {
      "x-api-key": apiKey,
    },
  });
  return response.data;
}
