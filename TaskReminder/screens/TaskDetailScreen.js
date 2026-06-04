import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  TextInput,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { fetchTasks, updateTask } from "../services/api";
import {
  updateTaskReminder,
  cancelTaskReminder,
} from "../notifications/localNotifications";
import NotificationToggle from "../components/NotificationToggle";

export default function TaskDetailScreen({ route, navigation }) {
  const { taskId } = route.params;
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dueTime, setDueTime] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    loadTask();
  }, [taskId]);

  useEffect(() => {
    // Ensure any Notifications API differences are handled when toggling
    return () => {
      // no-op cleanup placeholder
    };
  }, []);

  const loadTask = async () => {
    try {
      const all = await fetchTasks();
      const found = all.find((t) => t.id === taskId);
      if (found) {
        setTask(found);
        setTitle(found.title);
        setDescription(found.description || "");
        setDueTime(new Date(found.due_time));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Update notification with new due time
      const newNotifId = await updateTaskReminder(task.notification_id, {
        ...task,
        title,
        due_time: dueTime.toISOString(),
      });

      const updated = await updateTask(task.id, {
        title,
        description,
        due_time: dueTime.toISOString(),
        notification_id: newNotifId,
      });

      setTask(updated);
      Alert.alert("Saved", "Task updated successfully");
      navigation.goBack();
    } catch (e) {
      Alert.alert("Error", "Failed to save task");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async () => {
    setSaving(true);
    try {
      const newEnabled = !task.notifications_enabled;
      let newNotifId = task.notification_id;

      if (newEnabled) {
        newNotifId = await updateTaskReminder(null, task);
      } else {
        await cancelTaskReminder(task.notification_id);
        newNotifId = null;
      }

      const updated = await updateTask(task.id, {
        notifications_enabled: newEnabled,
        notification_id: newNotifId,
      });
      setTask(updated);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  if (!task) {
    return (
      <View style={styles.center}>
        <Text>Task not found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.label}>Title</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, { height: 80 }]}
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <Text style={styles.label}>Due Time</Text>
        <TouchableOpacity
          style={styles.dateBtn}
          onPress={() => setShowPicker(true)}
        >
          <Text style={styles.dateBtnText}>{dueTime.toLocaleString()}</Text>
        </TouchableOpacity>

        {showPicker && (
          <DateTimePicker
            value={dueTime}
            mode="datetime"
            display="default"
            onChange={(event, date) => {
              setShowPicker(false);
              if (date) setDueTime(date);
            }}
          />
        )}

        <View style={styles.toggleRow}>
          <NotificationToggle
            enabled={task.notifications_enabled}
            onToggle={handleToggle}
            disabled={saving}
          />
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.disabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>Save Changes</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f4f6", padding: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    elevation: 2,
  },
  label: { fontSize: 13, color: "#6b7280", marginBottom: 4, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
  },
  dateBtn: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    padding: 12,
  },
  dateBtnText: { fontSize: 15, color: "#374151" },
  toggleRow: { marginTop: 16 },
  saveBtn: {
    backgroundColor: "#6366f1",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginTop: 20,
  },
  saveBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  disabled: { opacity: 0.6 },
});
