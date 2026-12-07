/* eslint-disable import/first */
/**
 * App entry.
 *
 * The UI waits for fonts and persisted navigation. Study data is restored
 * separately by authStore.loadSession() into the habitStore singleton.
 */

if (__DEV__) {
  // Load Reactotron in development only, so it stays out of the production bundle.
  require("./devtools/ReactotronConfig.ts")
}

import "./i18n"
import "./utils/ignoreWarnings"
import { useFonts } from "expo-font"
import React, { useEffect } from "react"
import { initialWindowMetrics, SafeAreaProvider } from "react-native-safe-area-context"
import { AppNavigator, useNavigationPersistence } from "./navigators"
import { ErrorBoundary } from "./screens/ErrorScreen/ErrorBoundary"
import * as storage from "./utils/storage"
import { customFontsToLoad } from "./theme"
import Config from "./config"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { ViewStyle } from "react-native"
import * as Notifications from "expo-notifications"
import { authStore } from "app/models/auth-store"
import { supabase } from "app/services/api/supabase"
import { navigationRef } from "./navigators/navigation-utilities"

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true, // iOS-specific
    shouldShowList: true, // iOS-specific
  }),
})

async function registerForPushNotificationsAsync() {
  const { status } = await Notifications.requestPermissionsAsync()
  if (status !== "granted") {
    alert("Enable notifications to get reminders")
  }
}

export const NAVIGATION_PERSISTENCE_KEY = "NAVIGATION_STATE"

interface AppProps {
  hideSplashScreen: () => Promise<boolean>
}

export default function App(props: AppProps) {
  const { hideSplashScreen } = props
  const {
    initialNavigationState,
    onNavigationStateChange,
    isRestored: isNavigationStateRestored,
  } = useNavigationPersistence(storage, NAVIGATION_PERSISTENCE_KEY)

  const [areFontsLoaded] = useFonts(customFontsToLoad)

  useEffect(() => {
    registerForPushNotificationsAsync()
    authStore.loadSession()
  }, [])

  // Register before the early return so the listener exists on the first mount.
  useEffect(() => {
    const { data: subscription } = supabase.auth.onAuthStateChange((event, _session) => {
      if (event === "PASSWORD_RECOVERY") {
        navigationRef.current?.navigate("PasswordReset")
      }
    })

    return () => subscription.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!isNavigationStateRestored || !areFontsLoaded) return
    const timeout = setTimeout(hideSplashScreen, 500)
    return () => clearTimeout(timeout)
  }, [areFontsLoaded, hideSplashScreen, isNavigationStateRestored])

  if (!isNavigationStateRestored || !areFontsLoaded) return null

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <ErrorBoundary catchErrors={Config.catchErrors}>
        <GestureHandlerRootView style={$container}>
          <AppNavigator
            initialState={initialNavigationState}
            onStateChange={onNavigationStateChange}
          />
        </GestureHandlerRootView>
      </ErrorBoundary>
    </SafeAreaProvider>
  )
}

const $container: ViewStyle = { flex: 1 }
