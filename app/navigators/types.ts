//Types.ts

import { BottomTabScreenProps } from "@react-navigation/bottom-tabs"
import { CompositeScreenProps, NavigatorScreenParams } from "@react-navigation/native"
import { StackScreenProps } from "@react-navigation/stack"

export type HomeStackParamList = {
  Home: undefined
  CreateHabit: undefined
  CreateNewHabit: undefined
  EditHabit: {
    habitId: string // used to be number
  }
}

export type TabParamList = {
  HomeStack: NavigatorScreenParams<HomeStackParamList>
  Statistics: undefined
  ExperimentalStats: undefined // ✅ This makes it work
}

export type HomeStackScreenProps<T extends keyof HomeStackParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, "HomeStack">,
  StackScreenProps<HomeStackParamList, T>
>
export type StatisticsScreenProps = BottomTabScreenProps<TabParamList, "Statistics">

export type HomeNavProps = HomeStackScreenProps<"Home">["navigation"]

export type AuthStackParamList = {
  Login: undefined
  ForgotPassword: undefined  
  PasswordReset: undefined
  Signup: undefined 
}

export type RootParamList = {
  AuthStack: NavigatorScreenParams<AuthStackParamList>
  MainTabs: NavigatorScreenParams<TabParamList>
}
