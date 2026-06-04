import * as Notifications from 'expo-notifications';

// Schedule a reminder 10 minutes before due time
export async function scheduleTaskReminder(task) {
  const triggerTime = new Date(task.due_time);
  triggerTime.setMinutes(triggerTime.getMinutes() - 10);

  // Don't schedule if the time is in the past
  if (triggerTime <= new Date()) {
    return null;
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '⏰ Task due soon!',
      body: `"${task.title}" is due in 10 minutes`,
      sound: 'default',
      categoryIdentifier: 'task-reminder',
      // Data payload drives navigation when notification is tapped
      data: {
        taskId: task.id,
        screen: 'TaskDetail',
      },
    },
    trigger: {
      date: triggerTime,
      channelId: 'task-reminders',
    },
  });

  return id;
}

// Cancel a specific scheduled notification
export async function cancelTaskReminder(notificationId) {
  if (!notificationId) return;
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

// Update: cancel old one and schedule a new one
export async function updateTaskReminder(oldNotificationId, task) {
  await cancelTaskReminder(oldNotificationId);
  return scheduleTaskReminder(task);
}

// Get all currently scheduled notifications (useful for debugging)
export async function getAllScheduled() {
  return await Notifications.getAllScheduledNotificationsAsync();
}