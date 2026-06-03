import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  Platform,
  Alert,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { loadTasks, saveTasks } from "../api/storage";
import { scheduleLocalNotification } from "../notifications/notificationHelper";
import { createTask } from "../api/backendApi";

// Lets the user create a task with a title and due date/time.
export default function AddTaskScreen({ navigation }) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [saving, setSaving] = useState(false);

  // Saves the new task and schedules its local notification.
  async function saveTask() {
    if (!title.trim()) {
      Alert.alert("Missing title", "Please enter a task title.");
      return;
    }

    setSaving(true);
    try {
      const task = {
        id: Date.now().toString(),
        title: title.trim(),
        datetime: dueDate.toISOString(),
        notificationId: null,
      };

      let notificationId = null;
      try {
        notificationId = await scheduleLocalNotification(task);
      } catch (err) {
        console.warn("scheduleLocalNotification error", err);
        // continue saving the task even if scheduling failed
      }

      const savedTask = { ...task, notificationId };

      const existingTasks = await loadTasks();
      await saveTasks([...existingTasks, savedTask]);

      // Try to notify the backend so it can schedule a remote push as well.
      try {
        await createTask({
          userId: "student1",
          taskId: savedTask.id,
          title: savedTask.title,
          body: "Task is due",
          dueAt: savedTask.datetime,
          notifyMethod: "remote",
        });
      } catch (err) {
        // Non-fatal: backend may be unreachable in local testing.
        console.warn("createTask failed", err?.message || err);
      }

      Alert.alert("Saved", "Task saved successfully.", [
        {
          text: "OK",
          onPress: () => navigation.navigate("Home", { newTask: savedTask }),
        },
      ]);
    } catch (err) {
      console.warn("saveTask error", err);
      Alert.alert("Save failed", "Could not save the task. Try again.");
    } finally {
      setSaving(false);
    }
  }

  // Updates the chosen date from the picker.
  function onDateChange(event, selectedDate) {
    setShowPicker(false);
    if (selectedDate) {
      setDueDate(selectedDate);
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.label}>Task title</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="Example: Submit assignment"
        style={styles.input}
      />

      <Text style={styles.label}>Due date and time</Text>
      <View style={styles.pickerRow}>
        <Text style={styles.dateText}>{dueDate.toLocaleString()}</Text>
        <Button
          title="Pick"
          color="#6C63FF"
          onPress={() => setShowPicker(true)}
        />
      </View>

      {showPicker ? (
        <DateTimePicker
          value={dueDate}
          mode="datetime"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={onDateChange}
        />
      ) : null}

      <View style={styles.saveButton}>
        <Button
          title={saving ? "Saving..." : "Save Task"}
          color="#6C63FF"
          onPress={saveTask}
          disabled={saving}
        />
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
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: "#111827",
  },
  pickerRow: {
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateText: {
    flex: 1,
    paddingRight: 12,
    color: "#111827",
  },
  saveButton: {
    marginTop: 20,
  },
});
