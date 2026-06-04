import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import NotificationToggle from './NotificationToggle';

export default function TaskItem({ task, onPress, onToggleNotification, toggling }) {
  const dueDate = new Date(task.due_time);
  const isOverdue = dueDate < new Date();

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      <View style={styles.left}>
        <Text style={styles.title} numberOfLines={1}>{task.title}</Text>
        <Text style={[styles.due, isOverdue && styles.overdue]}>
          {isOverdue ? '⚠ Overdue: ' : '📅 Due: '}
          {dueDate.toLocaleString()}
        </Text>
      </View>
      <NotificationToggle
        enabled={task.notifications_enabled}
        onToggle={() => onToggleNotification(task)}
        disabled={toggling}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  left: { flex: 1, marginRight: 12 },
  title: { fontSize: 16, fontWeight: '600', color: '#1f2937', marginBottom: 4 },
  due: { fontSize: 13, color: '#6b7280' },
  overdue: { color: '#ef4444' },
});