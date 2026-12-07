# Sorin Study

Sorin Study is a published iOS application for planning study sessions and recording daily progress. Users can record daily progress, review completion history and streaks, and keep their study data on their device without creating an account. An account is optional and enables cloud synchronization.

The app is available on the [Apple App Store](https://apps.apple.com/us/app/sorin-study/id6772776460).

This repository contains a separate portfolio copy of the Sorin Study application source, prepared for code review and presentation. It is not the exact source snapshot used to build the currently published App Store version. The original release project is maintained separately.

## Screenshots

Daily check-in for the selected day, with progress toward each session's target and today's session list.

<p align="center">
  <img src="Screenshots/StudyHome.png" alt="Daily check-in and today's study sessions" width="220">
</p>

Monthly completion totals, a completion chart, and progress by subject.

<p align="center">
  <img src="Screenshots/StudyStats.png" alt="Monthly completion stats and subject progress" width="220">
  <img src="Screenshots/Studystats2.png" alt="Subject completion rates, a study calendar, and streaks" width="220">
</p>

Per-session calendars with current streak, longest streak, and completed, partial, missed, and unscheduled days. The last image is the study session list, used to edit, pause, or delete a session.

<p align="center">
  <img src="Screenshots/StudyStats3.png" alt="Study calendars with streaks and daily status" width="220">
  <img src="Screenshots/StudyList.png" alt="Study session list" width="220">
</p>

## Features

- Create a study session with a name, target, unit, weekly schedule, color, icon, and reminder.
- Check progress in and out for a selected day.
- Pause, edit, or soft-delete a session.
- Review completion totals, subject progress, calendars, and streaks.
- Store sessions and progress on the device.
- Use the app as a guest, without an account.
- Schedule a local reminder at the study session time, or 5, 15, 30, or 60 minutes before.
- Create an account, sign in, and open a password-reset screen.
- When an account is created or a guest signs in, copy the on-device sessions and progress to Supabase.
- After sign-in, refresh the device from that account's cloud data.

Editing a session updates the device and reschedules its reminder. Those edited fields are not currently sent to Supabase. Creating sessions, recording progress, pausing sessions, and deleting sessions are synchronized to Supabase when a user is signed in.

## Technology stack

Versions below are the ones declared in `package.json`.

- React Native 0.81.5
- Expo SDK 54 (`expo` ~54.0.31)
- React 19.1.0
- TypeScript ~5.9.2
- MobX 6.12.3 and MobX-State-Tree 5.3.0
- AsyncStorage 2.2.0
- Supabase JS 2.86.2
- Expo Notifications ~0.32.16
- React Navigation 6
- date-fns and dayjs

The published app's bundle identifier is `com.sorin.study`. The Expo slug remains `habittracker` from the earlier project. That slug is an Expo project identifier, not the name of the product.

## Architecture

The app is local-first. The application's primary state is managed by a single MobX-State-Tree store, `habitStore`, defined in `app/models/habit-store.ts`. The store retains legacy habit-tracker naming, but manages study sessions and daily progress records.

Every change to that store is written to AsyncStorage under the key `HabitStoreSnapshot`. On launch, `authStore.loadSession()` asks Supabase whether a session already exists. With no account, it restores `HabitStoreSnapshot`. With an account, it replaces the in-memory store from that account's Supabase rows.

Sign-up and sign-in load the on-device snapshot, insert its sessions and activity into Supabase, then load the cloud rows back onto the device. If there is no local data, migration stops. Cloud calls are skipped when nobody is signed in, so a guest's data stays on the device.

Supabase is used for email/password authentication and for two tables reached from `app/services/api/habit-sync.ts`. Those tables and several columns still use habit-tracker names. The app maps them to the study-session fields in the store. Sync failures are logged and do not roll back the local change.

Reminders are local scheduled notifications, not remote push. `scheduleHabitReminder` reads the session time and the saved reminder string, subtracts the matching offset, and schedules a repeating calendar notification. The forms offer a reminder at the study session time, or 5, 15, 30, or 60 minutes before. Older saved values, including `At the habit time`, remain supported.

The password-reset request uses a legacy redirect, `habitrak://reset-password`. The app scheme in this project is `sorin-study`.

## Project structure

| Path | Role |
|---|---|
| `App.tsx`, `app/app.tsx` | Splash, fonts, saved navigation, notification permission, and auth startup |
| `app/navigators/app-navigator.tsx` | Home, statistics, create, session list, and account tabs |
| `app/screens/home.tsx` | Daily check-in |
| `app/screens/create-new-habit.tsx` | Create-session form |
| `app/screens/edit-habit.tsx` | Edit-session form |
| `app/screens/create-habit.tsx` | Study session list |
| `app/screens/ExperimentalStatsScreen.tsx` | Statistics, calendars, and streaks |
| `app/screens/LoginScreen.tsx`, `SignupScreen.tsx`, `ForgotPasswordScreen.tsx`, `passwordReset.tsx` | Account flows |
| `app/models/habit-store.ts` | Session state, streaks, reminders, and local persistence |
| `app/models/auth-store.ts` | Session, sign-in, sign-up, and guest migration |
| `app/services/api/supabase.ts` | Supabase client |
| `app/services/api/habit-sync.ts` | Cloud insert, activity sync, hydration, and guest migration |
| `app/components/`, `app/theme/`, `app/i18n/` | Shared UI, theme, and the strings the home and error screens use |

`create-habit.tsx` is the session list, not the create form. The create form is `create-new-habit.tsx`. Route names such as `CreateHabit` and `Statistics` are unchanged because navigation state is persisted under those names.

## Development setup

This repository is primarily intended for source-code review and portfolio presentation. A clean dependency installation, TypeScript compilation, automated tests, and Expo launch have not yet been verified for this portfolio copy.
