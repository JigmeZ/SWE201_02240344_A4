import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import TaskItem from "../components/TaskItem";
import {
  fetchTasks,
  createTask,
  updateTask,
  deleteTask,
} from "../services/api";
import {
  scheduleTaskReminder,
  cancelTaskReminder,
  updateTaskReminder,
} from "../notifications/localNotifications";
import * as Notifications from "expo-notifications";

export default function HomeScreen({ navigation }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [dueTime, setDueTime] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [inAppAlert, setInAppAlert] = useState(null);
  const notifListener = useRef();
  const responseListener = useRef();

  const loadTasks = useCallback(async () => {
    try {
      const data = await fetchTasks();
      setTasks(data);
    } catch (e) {
      Alert.alert("Error", "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();

    // Foreground notification handler — show in-app banner
    notifListener.current = Notifications.addNotificationReceivedListener(
      (notification) => {
        setInAppAlert(notification.request.content.body);
        setTimeout(() => setInAppAlert(null), 4000);
      },
    );

    // Tap handler — navigate to TaskDetail
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const { taskId, screen } = response.notification.request.content.data;
        if (screen === "TaskDetail" && taskId) {
          navigation.navigate("TaskDetail", { taskId });
        }
      });

    return () => {
      try {
        if (
          notifListener.current &&
          typeof notifListener.current.remove === "function"
        ) {
          notifListener.current.remove();
        } else if (
          notifListener.current &&
          Notifications.removeNotificationSubscription
        ) {
          Notifications.removeNotificationSubscription(notifListener.current);
        }
      } catch (e) {
        console.warn("Error removing notifListener subscription", e);
      }

      try {
        if (
          responseListener.current &&
          typeof responseListener.current.remove === "function"
        ) {
          responseListener.current.remove();
        } else if (
          responseListener.current &&
          Notifications.removeNotificationSubscription
        ) {
          Notifications.removeNotificationSubscription(
            responseListener.current,
          );
        }
      } catch (e) {
        console.warn("Error removing responseListener subscription", e);
      }
    };
  }, []);

  const handleAddTask = async () => {
    if (!newTitle.trim()) {
      Alert.alert("Validation", "Please enter a task title");
      return;
    }
    try {
      const task = await createTask({
        title: newTitle.trim(),
        description: newDesc.trim(),
        due_time: dueTime.toISOString(),
        notifications_enabled: true,
      });

      // Schedule local notification
      const notifId = await scheduleTaskReminder(task);
      if (notifId) {
        await updateTask(task.id, { notification_id: notifId });
        task.notification_id = notifId;
      }

      setTasks((prev) => [...prev, task]);
      setModalVisible(false);
      setNewTitle("");
      setNewDesc("");
      setDueTime(new Date());
    } catch (e) {
      Alert.alert("Error", "Failed to create task");
    }
  };

  const handleToggleNotification = async (task) => {
    setToggling(true);
    try {
      const newEnabled = !task.notifications_enabled;
      let newNotifId = task.notification_id;

      if (newEnabled) {
        // Re-schedule
        newNotifId = await scheduleTaskReminder(task);
      } else {
        // Cancel
        await cancelTaskReminder(task.notification_id);
        newNotifId = null;
      }

      await updateTask(task.id, {
        notifications_enabled: newEnabled,
        notification_id: newNotifId,
      });

      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? {
                ...t,
                notifications_enabled: newEnabled,
                notification_id: newNotifId,
              }
            : t,
        ),
      );
    } catch (e) {
      Alert.alert("Error", "Failed to update notification");
    } finally {
      setToggling(false);
    }
  };

  const handleDelete = async (task) => {
    Alert.alert("Delete Task", `Delete "${task.title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await cancelTaskReminder(task.notification_id);
          await deleteTask(task.id);
          setTasks((prev) => prev.filter((t) => t.id !== task.id));
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* In-app notification banner (foreground) */}
      {inAppAlert && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>🔔 {inAppAlert}</Text>
        </View>
      )}

      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TaskItem
            task={item}
            onPress={() =>
              navigation.navigate("TaskDetail", { taskId: item.id })
            }
            onToggleNotification={handleToggleNotification}
            onLongPress={() => handleDelete(item)}
            toggling={toggling}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No tasks yet. Tap + to add one.</Text>
        }
        contentContainerStyle={{ padding: 16 }}
      />

      {/* Settings button */}
      <TouchableOpacity
        style={styles.settingsBtn}
        onPress={() => navigation.navigate("Settings")}
      >
        <Text style={styles.settingsBtnText}>⚙ Notification Settings</Text>
      </TouchableOpacity>

      {/* Add Task FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Add Task Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>New Task</Text>

            <TextInput
              style={styles.input}
              placeholder="Task title *"
              value={newTitle}
              onChangeText={setNewTitle}
            />
            <TextInput
              style={styles.input}
              placeholder="Description (optional)"
              value={newDesc}
              onChangeText={setNewDesc}
            />

            <TouchableOpacity
              style={styles.dateBtn}
              onPress={() => setShowPicker(true)}
            >
              <Text style={styles.dateBtnText}>
                📅 Due: {dueTime.toLocaleString()}
              </Text>
            </TouchableOpacity>

            {showPicker && (
              <DateTimePicker
                value={dueTime}
                mode="datetime"
                display="default"
                minimumDate={new Date()}
                onChange={(event, date) => {
                  setShowPicker(false);
                  if (date) setDueTime(date);
                }}
              />
            )}

            <TouchableOpacity style={styles.saveBtn} onPress={handleAddTask}>
              <Text style={styles.saveBtnText}>Save Task</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f4f6" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  empty: { textAlign: "center", color: "#9ca3af", marginTop: 60, fontSize: 16 },
  banner: {
    backgroundColor: "#6366f1",
    padding: 12,
    margin: 12,
    borderRadius: 8,
  },
  bannerText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  settingsBtn: {
    margin: 16,
    marginBottom: 0,
    padding: 12,
    backgroundColor: "#fff",
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  settingsBtnText: { color: "#6366f1", fontWeight: "600" },
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    backgroundColor: "#6366f1",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
  },
  fabText: { color: "#fff", fontSize: 28, lineHeight: 32 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 16,
    color: "#1f2937",
  },
  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 15,
  },
  dateBtn: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  dateBtnText: { fontSize: 15, color: "#374151" },
  saveBtn: {
    backgroundColor: "#6366f1",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginBottom: 8,
  },
  saveBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  cancelBtn: { alignItems: "center", padding: 10 },
  cancelBtnText: { color: "#6b7280", fontSize: 15 },
});
