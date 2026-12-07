
/**
 * The app navigator (formerly "AppNavigator" and "MainNavigator") is used for the primary
 * navigation flows of your app.
 * Generally speaking, it will contain an auth flow (registration, login, forgot password)
 * and a "main" flow which the user will use once logged in.
 */
import { DarkTheme, DefaultTheme, NavigationContainer } from "@react-navigation/native"
import { createNativeStackNavigator } from "@react-navigation/native-stack"
import { observer } from "mobx-react-lite"
import React from "react"
import { useColorScheme } from "react-native"
import * as Screens from "app/screens"
import Config from "../config"
import { navigationRef, useBackButtonHandler } from "./navigation-utilities"
import { colors } from "app/theme"
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs"
import MaterialIcons from "@expo/vector-icons/MaterialIcons"
import { HomeStackParamList, TabParamList } from "app/navigators/types"
import { ExperimentalStatsScreen } from "app/screens/ExperimentalStatsScreen"
import { AuthStackNavigator } from "./AuthStackNavigator"

const exitRoutes = Config.exitRoutes

const Stack = createNativeStackNavigator<HomeStackParamList>()

const HomeStack = observer(function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        navigationBarColor: colors.background,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="Home" component={Screens.HomeScreen} />
      <Stack.Screen name="CreateHabit" component={Screens.CreateHabitScreen} />
      <Stack.Screen name="CreateNewHabit" component={Screens.CreateNewHabitScreen} />
      <Stack.Screen name="EditHabit" component={Screens.EditHabitScreen} />
    </Stack.Navigator>
  )
})

const Tab = createBottomTabNavigator<TabParamList>()

export interface NavigationProps
  extends Partial<React.ComponentProps<typeof NavigationContainer>> {}

export const AppNavigator = observer(function AppNavigator(props: NavigationProps) {
  const colorScheme = useColorScheme()

  useBackButtonHandler((routeName) => exitRoutes.includes(routeName))

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={colorScheme === "dark" ? DarkTheme : DefaultTheme}
      {...props}
    >
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color }) => {
            let iconName: keyof (typeof MaterialIcons)["glyphMap"]

            if (route.name === "HomeStack") {
              iconName = focused ? "home-filled" : "home"
            } else if (route.name === "Statistics") {
              iconName = "format-list-bulleted"
            } else if (route.name === "ExperimentalStats" || route.name === "SandboxStatistics") {
              iconName = "bar-chart"
            } else {
              iconName = "circle"
            }

            return <MaterialIcons name={iconName} size={36} color={color} />
          },

          tabBarActiveTintColor: colors.palette.primary600,
          tabBarInactiveTintColor: colors.palette.neutral600,
          headerShown: false,
          tabBarShowLabel: false,

          tabBarStyle: {
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 70,
            backgroundColor: "#fff",
            borderTopWidth: 1,
            borderTopColor: "#ddd",
            borderRadius: 0,
            elevation: 0,
            shadowOpacity: 0,
            margin: 0,
            paddingHorizontal: 0,
          },

          tabBarItemStyle: {
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
          },

          safeAreaInsets: { bottom: 0 },
        })}
        sceneContainerStyle={{ backgroundColor: colors.background }}
      >
        <Tab.Screen name="HomeStack" component={HomeStack} />
        <Tab.Screen name="ExperimentalStats" component={ExperimentalStatsScreen} />

        <Tab.Screen
          name="CreateHabit"
          component={Screens.CreateNewHabitScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="add-circle" size={36} color={color} />
            ),
            tabBarLabel: "",
          }}
        />

        {/* Persisted route name for the study list. The label is hidden. */}
        <Tab.Screen name="Statistics" component={Screens.CreateHabitScreen} />

        <Tab.Screen
  name="User"
  component={AuthStackNavigator}
  options={{
    tabBarIcon: ({ color }) => (
      <MaterialIcons name="person" size={36} color={color} />
    ),
    tabBarLabel: "",
  }}
/>
  
      </Tab.Navigator>
    </NavigationContainer>
  )
})
