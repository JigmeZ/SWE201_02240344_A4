import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Pressable,
  Button,
} from "react-native";
import { loadTasks, saveTasks } from "../api/storage";
import {
  getPermissionStatus,
  scheduleLocalNotification,
  cancelNotification,
} from "../notifications/notificationHelper";

// Renders one task row with a bell toggle.
function TaskCard({ item, onToggle, onPress, notificationsEnabled }) {
  return (
    <Pressable style={styles.card} onPress={() => onPress(item)}>
      <View style={styles.cardText}>
        <Text style={styles.taskTitle}>{item.title}</Text>
        <Text style={styles.taskTime}>
          {new Date(item.datetime).toLocaleString()}
        </Text>
      </View>

      <Pressable
        style={[
          styles.actionButton,
          item.notificationId ? styles.actionOn : styles.actionOff,
          !notificationsEnabled && styles.bellDisabled,
        ]}
        onPress={() => onToggle(item)}
        disabled={!notificationsEnabled}
      >
        <Text style={styles.actionText}>
          {item.notificationId ? "Turn Off" : "Turn On"}
        </Text>
      </Pressable>
    </Pressable>
  );
}

// Shows the task list, permission banner, and add-task button.
export default function HomeScreen({ navigation, route }) {
  const [tasks, setTasks] = useState([]);
  const [permissionStatus, setPermissionStatus] = useState("pending");

  // Loads tasks and permission state when the screen opens.
  useEffect(() => {
    async function loadScreenData() {
      const savedTasks = await loadTasks();
      setTasks(savedTasks);

      const permissions = await getPermissionStatus();
      setPermissionStatus(permissions?.granted ? "granted" : "denied");
    }

    loadScreenData();

    const unsubscribe = navigation.addListener("focus", loadScreenData);
    return unsubscribe;
  }, [navigation]);

  // If a new task was passed via navigation params, merge it into state so it
  // appears immediately without waiting for storage reload.
  useEffect(() => {
    if (route?.params?.newTask) {
      setTasks((prev) => {
        // Avoid duplicates if the task already exists
        if (prev.find((t) => t.id === route.params.newTask.id)) return prev;
        return [...prev, route.params.newTask];
      });

      // clear the param so re-focusing doesn't re-add the same task
      navigation.setParams({ newTask: null });
    }
  }, [route?.params?.newTask, navigation]);

  // Enables or disables the task notification and saves the updated task list.
  async function toggleTaskNotification(task) {
    const nextTasks = [...tasks];
    const index = nextTasks.findIndex(
      (currentTask) => currentTask.id === task.id,
    );
    if (index === -1) {
      return;
    }

    const currentTask = nextTasks[index];

    if (currentTask.notificationId) {
      await cancelNotification(currentTask.notificationId);
      nextTasks[index] = { ...currentTask, notificationId: null };
    } else {
      const notificationId = await scheduleLocalNotification(currentTask);
      nextTasks[index] = {
        ...currentTask,
        notificationId: notificationId || null,
      };
    }

    setTasks(nextTasks);
    await saveTasks(nextTasks);
  }

  // Opens the task detail screen for the selected task.
  function openTaskDetail(task) {
    navigation.navigate("TaskDetail", { taskId: task.id });
  }

  // Opens the add-task screen.
  function goToAddTask() {
    navigation.navigate("AddTask");
  }

  return (
    <View style={styles.screen}>
      <View
        style={[
          styles.permissionBanner,
          permissionStatus === "granted"
            ? styles.permissionGranted
            : styles.permissionDenied,
        ]}
      >
        <Text style={styles.permissionText}>
          Notifications {permissionStatus === "granted" ? "granted" : "denied"}
        </Text>
        {permissionStatus === "denied" ? (
          <Text style={styles.permissionNote}>
            Permission is needed so the app can remind you when a task is due.
          </Text>
        ) : null}
      </View>

      <FlatList
        data={[...tasks].sort(
          (a, b) => new Date(a.datetime) - new Date(b.datetime),
        )}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TaskCard
            item={item}
            onToggle={toggleTaskNotification}
            onPress={openTaskDetail}
            notificationsEnabled={permissionStatus === "granted"}
          />
        )}
        contentContainerStyle={
          tasks.length === 0 ? styles.emptyList : styles.list
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No tasks yet. Add your first reminder.
          </Text>
        }
      />

      <View style={styles.footer}>
        <Button title="Add Task" color="#6C63FF" onPress={goToAddTask} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  permissionBanner: {
    margin: 16,
    padding: 12,
    borderRadius: 12,
  },
  permissionGranted: {
    backgroundColor: "#E8E6FF",
  },
  permissionDenied: {
    backgroundColor: "#F3F4F6",
  },
  permissionText: {
    color: "#1F2937",
    fontWeight: "700",
    textAlign: "center",
  },
  permissionNote: {
    marginTop: 4,
    color: "#4B5563",
    textAlign: "center",
    fontSize: 12,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  emptyText: {
    textAlign: "center",
    color: "#6B7280",
  },
  card: {
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardText: {
    flex: 1,
    paddingRight: 12,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  taskTime: {
    marginTop: 4,
    color: "#6B7280",
    fontSize: 13,
  },
  actionButton: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  actionOn: {
    backgroundColor: "#E8E6FF",
  },
  actionOff: {
    backgroundColor: "#E5E7EB",
  },
  bellDisabled: {
    opacity: 0.4,
  },
  actionText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#111827",
  },
  footer: {
    padding: 16,
  },
});
