import React, { useEffect, useRef, useState } from "react";
import {
  NavigationContainer,
  createNavigationContainerRef,
} from "@react-navigation/native";
import { View, Text, StyleSheet } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import AppNavigator from "./navigation/AppNavigator";
import {
  requestPermissions,
  getExpoPushTokenAsync,
} from "./notifications/notificationHelper";
import { registerToken } from "./api/backendApi";

const navigationRef = createNavigationContainerRef();
const USER_ID = "student1";

// Sets up the root app, notification listeners, and startup token registration.
export default function App() {
  const [banner, setBanner] = useState("");
  const [pendingTaskId, setPendingTaskId] = useState(null);
  const [navigationReady, setNavigationReady] = useState(false);
  const bannerTimerRef = useRef(null);

  // Navigates to the task detail screen when we have a task id and the navigator is ready.
  function goToTaskDetail(taskId) {
    if (!taskId || !navigationRef.isReady()) {
      return;
    }
    navigationRef.navigate("TaskDetail", { taskId });
  }

  // Shows a simple banner for notifications received while the app is open.
  function showBanner(title, body) {
    const message = body ? `${title} - ${body}` : title;
    setBanner(message);
    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = setTimeout(() => setBanner(""), 3000);
  }

  // Requests permission, gets the Expo push token, and registers it with the backend.
  async function registerPushToken() {
    try {
      const permission = await requestPermissions();
      if (!permission?.granted) {
        return;
      }

      if (!Device.isDevice) {
        return;
      }

      const tokenResult = await getExpoPushTokenAsync();
      if (!tokenResult?.data) {
        return;
      }

      await registerToken(USER_ID, tokenResult.data);
    } catch (error) {
      console.warn("Failed to register push token", error);
    }
  }

  useEffect(() => {
    registerPushToken();

    const receivedSubscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        const title = notification.request.content.title || "Reminder";
        const body = notification.request.content.body || "";
        showBanner(title, body);
      },
    );

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const taskId = response?.notification?.request?.content?.data?.taskId;
        if (taskId) {
          if (navigationRef.isReady()) {
            goToTaskDetail(taskId);
          } else {
            setPendingTaskId(taskId);
          }
        }
      });

    // Handles the case where the app starts from a notification tap.
    (async function handleColdStartTap() {
      const lastResponse =
        await Notifications.getLastNotificationResponseAsync();
      const taskId = lastResponse?.notification?.request?.content?.data?.taskId;
      if (taskId) {
        if (navigationRef.isReady()) {
          goToTaskDetail(taskId);
        } else {
          setPendingTaskId(taskId);
        }
      }
    })();

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
      if (bannerTimerRef.current) {
        clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (navigationReady && pendingTaskId) {
      goToTaskDetail(pendingTaskId);
      setPendingTaskId(null);
    }
  }, [navigationReady, pendingTaskId]);

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => setNavigationReady(true)}
    >
      <View style={styles.screen}>
        {banner ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>{banner}</Text>
          </View>
        ) : null}
        <AppNavigator />
      </View>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  banner: {
    backgroundColor: "#6C63FF",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  bannerText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontWeight: "600",
  },
});
