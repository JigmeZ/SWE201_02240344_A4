import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, Linking, Alert
} from 'react-native';
import * as Notifications from 'expo-notifications';
import { registerForPushNotifications } from '../notifications/notificationSetup';
import { getAllScheduled } from '../notifications/localNotifications';

export default function SettingsScreen() {
  const [permStatus, setPermStatus] = useState(null);
  const [pushToken, setPushToken] = useState(null);
  const [scheduledCount, setScheduledCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    const { status } = await Notifications.getPermissionsAsync();
    setPermStatus(status);
    const scheduled = await getAllScheduled();
    setScheduledCount(scheduled.length);
  };

  const handleRequestPermission = async () => {
    setLoading(true);
    try {
      const token = await registerForPushNotifications();
      if (token) {
        setPushToken(token);
        setPermStatus('granted');
        Alert.alert('Success', 'Notifications enabled and device registered!');
      } else {
        setPermStatus('denied');
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
      checkStatus();
    }
  };

  const isGranted = permStatus === 'granted';

  return (
    <View style={styles.container}>
      {/* Permission status card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Notification Permission</Text>
        <View style={[styles.badge, isGranted ? styles.granted : styles.denied]}>
          <Text style={styles.badgeText}>
            {isGranted ? '✓ Granted' : '✗ Denied / Not set'}
          </Text>
        </View>

        {!isGranted && (
          <>
            <Text style={styles.deniedMsg}>
              Notifications are blocked. Enable them to receive task reminders.
            </Text>
            <TouchableOpacity
              style={[styles.btn, loading && styles.disabled]}
              onPress={handleRequestPermission}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.btnText}>Request Permission</Text>
              }
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.linkBtn}
              onPress={() => Linking.openSettings()}
            >
              <Text style={styles.linkBtnText}>Open App Settings</Text>
            </TouchableOpacity>
          </>
        )}

        {isGranted && !pushToken && (
          <TouchableOpacity
            style={[styles.btn, loading && styles.disabled]}
            onPress={handleRequestPermission}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.btnText}>Register Device</Text>
            }
          </TouchableOpacity>
        )}
      </View>

      {/* Push token card */}
      {pushToken && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Push Token</Text>
          <Text style={styles.token} numberOfLines={3}>{pushToken}</Text>
          <Text style={styles.hint}>Device registered with backend ✓</Text>
        </View>
      )}

      {/* Scheduled notifications info */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Scheduled Reminders</Text>
        <Text style={styles.count}>{scheduledCount} active reminder(s)</Text>
        <TouchableOpacity style={styles.linkBtn} onPress={checkStatus}>
          <Text style={styles.linkBtnText}>Refresh</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 16 },
  card: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, marginBottom: 16, elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1f2937', marginBottom: 12 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginBottom: 12 },
  granted: { backgroundColor: '#d1fae5' },
  denied: { backgroundColor: '#fee2e2' },
  badgeText: { fontWeight: '700', fontSize: 13 },
  deniedMsg: { color: '#6b7280', fontSize: 14, marginBottom: 12, lineHeight: 20 },
  btn: {
    backgroundColor: '#6366f1', borderRadius: 8,
    padding: 12, alignItems: 'center', marginBottom: 8,
  },
  btnText: { color: '#fff', fontWeight: '700' },
  disabled: { opacity: 0.6 },
  linkBtn: { alignItems: 'center', padding: 8 },
  linkBtnText: { color: '#6366f1', fontWeight: '600' },
  token: { fontSize: 11, color: '#6b7280', fontFamily: 'monospace', marginBottom: 8 },
  hint: { fontSize: 13, color: '#10b981', fontWeight: '600' },
  count: { fontSize: 28, fontWeight: '700', color: '#6366f1', marginBottom: 8 },
});