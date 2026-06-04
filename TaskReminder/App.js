import React, { useEffect } from 'react';
import { registerForPushNotifications } from './notifications/notificationSetup';
import AppNavigator from './navigation/AppNavigator';

export default function App() {
  useEffect(() => {
    // Register for push notifications on app start
    registerForPushNotifications().catch(console.warn);
  }, []);

  return <AppNavigator />;
}