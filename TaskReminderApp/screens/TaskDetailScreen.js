import React, { useEffect, useState } from "react";
import { View, Text, Button, StyleSheet } from "react-native";
import { loadTasks, saveTasks } from "../api/storage";
import { cancelNotification } from "../notifications/notificationHelper";

// Shows the full details for one task.
export default function TaskDetailScreen({ route }) {
  const taskId = route?.params?.taskId;
  const [task, setTask] = useState(null);

  // Loads the matching task from storage when the screen opens.
  useEffect(() => {
    async function loadTask() {
      const allTasks = await loadTasks();
      const matchedTask = allTasks.find(
        (currentTask) => currentTask.id === taskId,
      );
      setTask(matchedTask || null);
    }

    loadTask();
  }, [taskId]);

  // Cancels the task notification and updates the stored task.
  async function cancelTaskNotification() {
    if (!task) {
      return;
    }

    await cancelNotification(task.notificationId);

    const allTasks = await loadTasks();
    const updatedTasks = allTasks.map((currentTask) =>
      currentTask.id === task.id
        ? { ...currentTask, notificationId: null }
        : currentTask,
    );

    await saveTasks(updatedTasks);
    setTask({ ...task, notificationId: null });
  }

  if (!task) {
    return (
      <View style={styles.screen}>
        <Text style={styles.emptyText}>Task not found.</Text>
      </View>
    );
  }

  const notificationState = task.notificationId ? "Scheduled" : "Not Scheduled";

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.title}>{task.title}</Text>
        <Text style={styles.time}>
          {new Date(task.datetime).toLocaleString()}
        </Text>

        <View
          style={[
            styles.badge,
            task.notificationId ? styles.badgeScheduled : styles.badgeCancelled,
          ]}
        >
          <Text style={styles.badgeText}>{notificationState}</Text>
        </View>

        <View style={styles.buttonRow}>
          <Button
            title="Cancel Notification"
            color="#6C63FF"
            onPress={cancelTaskNotification}
            disabled={!task.notificationId}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    padding: 16,
  },
  card: {
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    padding: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },
  time: {
    marginTop: 8,
    color: "#4B5563",
  },
  badge: {
    alignSelf: "flex-start",
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeScheduled: {
    backgroundColor: "#E8E6FF",
  },
  badgeCancelled: {
    backgroundColor: "#E5E7EB",
  },
  badgeText: {
    fontWeight: "700",
    color: "#111827",
  },
  buttonRow: {
    marginTop: 20,
  },
  emptyText: {
    textAlign: "center",
    color: "#6B7280",
    marginTop: 24,
  },
});
