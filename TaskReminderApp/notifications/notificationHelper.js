import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// Creates the Android notification channel used for task reminders.
async function ensureAndroidChannel() {
  if (Platform.OS !== "android") {
    return;
  }

  await Notifications.setNotificationChannelAsync("reminders", {
    name: "Task Reminders",
    importance: Notifications.AndroidImportance.HIGH,
  });
}

// Reads the current notification permission state without prompting the user.
export async function getPermissionStatus() {
  return Notifications.getPermissionsAsync();
}

// Asks the user for notification permission and makes sure the Android channel exists.
export async function requestPermissions() {
  const currentStatus = await Notifications.getPermissionsAsync();
  if (currentStatus.granted) {
    await ensureAndroidChannel();
    return currentStatus;
  }

  const nextStatus = await Notifications.requestPermissionsAsync();
  if (nextStatus.granted) {
    await ensureAndroidChannel();
  }

  return nextStatus;
}

// Returns the Expo push token after permission is granted.
export async function getExpoPushTokenAsync() {
  return Notifications.getExpoPushTokenAsync();
}

// Schedules a local notification for a task's due date and stores the task id in the payload.
export async function scheduleLocalNotification(task) {
  const permission = await requestPermissions();
  if (!permission?.granted) {
    return null;
  }

  const triggerDate = new Date(task.datetime);
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: task.title,
      body: "Task is due now",
      data: { taskId: task.id },
      sound: "default",
      channelId: "reminders",
    },
    trigger: triggerDate,
  });

  return notificationId;
}

// Cancels a scheduled local notification by id.
export async function cancelNotification(id) {
  if (!id) {
    return;
  }

  await Notifications.cancelScheduledNotificationAsync(id);
}
