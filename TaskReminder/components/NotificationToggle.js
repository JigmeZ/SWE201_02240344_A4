import React from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';

export default function NotificationToggle({ enabled, onToggle, disabled }) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Reminders</Text>
      <Switch
        value={enabled}
        onValueChange={onToggle}
        disabled={disabled}
        trackColor={{ false: '#d1d5db', true: '#a5b4fc' }}
        thumbColor={enabled ? '#6366f1' : '#9ca3af'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  label: {
    fontSize: 14,
    color: '#6b7280',
  },
});