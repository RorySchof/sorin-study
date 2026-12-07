
// app/services/habit-sync.ts

import { supabase } from "app/services/api/supabase"
import { authStore } from "app/models/auth-store"
import { habitStore } from "app/models/habit-store"
import { getSnapshot } from "mobx-state-tree"

// -------------------------------------------------------------
// SYNC HABIT
// -------------------------------------------------------------
export async function syncHabitToSupabase(habit: any) {
  const userId = authStore.user?.id
  if (!userId) return

  try {
    const { data, error } = await supabase
      .from("habits")
      .insert({
        user_id: userId,
        name: habit.name,
        emoji: habit.emoji,
        time: habit.time,
        category: habit.category,
        target: habit.target,
        unit: habit.unit,
        color: habit.color,
        frequency: habit.frequency,
        paused: habit.paused ?? false,
        deleted: habit.deleted ?? false,
      })
      .select()
      .single()

    if (error) {
      console.error("Habit sync error:", error.message)
      return
    }

    if (data?.id) {
      habitStore.reconcileHabitId(habit.id, String(data.id))
    }
  } catch (e) {
    console.error("Habit sync exception:", e)
  }
}


export async function syncActivityToSupabase(habitId: string, date: string, count: number) {
  const userId = authStore.user?.id
  if (!userId) return

  try {
    // 1) Upsert activity log
    const { error: logError } = await supabase
      .from("activity_log")
      .upsert(
        {
          user_id: userId,
          habit_id: habitId,
          date,
          count,
        },
        { onConflict: "user_id,habit_id,date" }
      )
      .select()

    if (logError) {
      console.error("Activity sync error:", logError.message)
    }

    // 2) Keep habits.current in sync with latest count
    const { error: habitError } = await supabase
      .from("habits")
      .update({ current: count })
      .eq("id", habitId)
      .select()

    if (habitError) {
      console.error("Habit current sync error:", habitError.message)
    }
  } catch (e) {
    console.error("Activity sync exception:", e)
  }
}

// -------------------------------------------------------------
// HYDRATE FROM SUPABASE
// -------------------------------------------------------------

export async function hydrateFromSupabase() {
  const userId = authStore.user?.id
  if (!userId) return

  try {
    const { data: habits, error: habitsError } = await supabase
      .from("habits")
      .select("*")
      .eq("user_id", userId)

    const { data: logs, error: logsError } = await supabase
      .from("activity_log")
      .select("*")
      .eq("user_id", userId)

    if (habitsError) console.error("Fetch habits error:", habitsError.message)
    if (logsError) console.error("Fetch logs error:", logsError.message)

    if (!habits || !logs) return

    const normalizedHabits = habits.map((h) => ({
      ...h,
      finished: h.finished ?? false,
      frequency: Array.isArray(h.frequency)
        ? h.frequency
        : (() => {
            try {
              return JSON.parse(h.frequency || "[]")
            } catch {
              return []
            }
          })(),
    }))

    const normalizedLogs = logs.map((l) => ({
      habitId: l.habit_id,
      date: l.date,      // keep full timestamp here
      count: l.count,
    }))


    habitStore.hydrateFromSupabase(normalizedHabits, normalizedLogs)
  } catch (e) {
    console.error("Hydration exception:", e)
  }
}

// -------------------------------------------------------------
// MIGRATE GUEST DATA → SUPABASE
// -------------------------------------------------------------

export async function migrateGuestDataToSupabase() {
  const userId = authStore.user?.id
  if (!userId) return

  // Ensure guest data is loaded
  await habitStore.load()

  const localHabits = habitStore.habits.slice()
  const localLogs = habitStore.activityLog.slice()

  if (localHabits.length === 0 && localLogs.length === 0) {
    return
  }

  // Insert habits
  const { data: insertedHabits, error: habitError } = await supabase
    .from("habits")
    .insert(
      localHabits.map((h) => ({
        user_id: userId,
        name: h.name,
        emoji: h.emoji,
        time: h.time,
        created_at: h.createdAt,
        category: h.category,
        target: h.target,
        unit: h.unit,
        color: h.color,
        frequency: h.frequency,
        paused: h.paused ?? false,
        deleted: h.deleted ?? false,
      }))
    )
    .select()

  if (habitError) {
    console.error("Habit migration error:", habitError.message)
    return
  }

  // Reconcile IDs in MST
  insertedHabits.forEach((row, idx) => {
    const localId = localHabits[idx].id
    const cloudId = row.id
    habitStore.reconcileHabitId(localId, cloudId)
    habitStore.reconcileLogHabitId(localId, cloudId)
  })

  // ⭐ Build logs from UPDATED MST snapshots (not localLogs)
  const logsToInsert = habitStore.activityLog.map((log) => {
    const snap = getSnapshot(log)
    return {
      user_id: userId,
      habit_id: snap.habitId,   // now the Supabase UUID
      date: snap.date,
      count: snap.count,
    }
  })

  // Insert logs
  const { error: logError } = await supabase
    .from("activity_log")
    .insert(logsToInsert)

  if (logError) {
    console.error("Log migration error:", logError.message)
  }

  await hydrateFromSupabase()
}
