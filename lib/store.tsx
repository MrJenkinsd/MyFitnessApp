import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { estimateCalories, getWorkout } from '@/lib/workouts';

/* ------------------------------------------------------------------ types */

export interface Goals {
  steps: number;
  activeMinutes: number;
  calories: number;
  /** Glasses (250 ml) per day. */
  water: number;
  workoutsPerWeek: number;
  /** Target body weight in kg. */
  weightKg: number;
}

export interface WorkoutLog {
  id: string;
  workoutId: string;
  name: string;
  /** ISO timestamp the workout finished. */
  date: string;
  seconds: number;
  setsDone: number;
  /** Total kg lifted (sets × reps × load). */
  volumeKg: number;
  calories: number;
}

export interface DayLog {
  steps: number;
  water: number;
}

export interface WeightEntry {
  /** YYYY-MM-DD */
  date: string;
  kg: number;
}

export interface Settings {
  name: string;
  unit: 'kg' | 'lb';
  theme: 'system' | 'light' | 'dark';
  haptics: boolean;
}

export interface FitnessState {
  goals: Goals;
  settings: Settings;
  workouts: WorkoutLog[];
  /** Keyed by YYYY-MM-DD. */
  days: Record<string, DayLog>;
  weights: WeightEntry[];
}

/* ---------------------------------------------------------------- helpers */

export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(d: Date, n: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + n);
  return next;
}

/** Monday 00:00 of the week containing `d`. */
export function startOfWeek(d: Date = new Date()): Date {
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const offset = (start.getDay() + 6) % 7;
  return addDays(start, -offset);
}

export function latestWeight(state: FitnessState): number {
  return state.weights[state.weights.length - 1]?.kg ?? 75;
}

const DEFAULT_GOALS: Goals = {
  steps: 10000,
  activeMinutes: 45,
  calories: 600,
  water: 8,
  workoutsPerWeek: 4,
  weightKg: 74,
};

const DEFAULT_SETTINGS: Settings = { name: 'Athlete', unit: 'kg', theme: 'system', haptics: true };

/** Small deterministic PRNG so the demo history looks the same on every device. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Twelve weeks of plausible history so the charts have something to show on first launch. */
export function demoState(now: Date = new Date()): FitnessState {
  const rand = rng(42);
  const days: Record<string, DayLog> = {};
  const workouts: WorkoutLog[] = [];
  const weights: WeightEntry[] = [];
  const rotation = ['push', 'tempo-run', 'pull', 'legs', 'hiit-20', 'mobility', 'cycle'];
  let kg = 79.8;

  for (let i = 83; i >= 0; i--) {
    const date = addDays(now, -i);
    const key = dayKey(date);
    const today = i === 0;
    days[key] = {
      steps: today ? 6240 : Math.round(5200 + rand() * 7800),
      water: today ? 4 : Math.round(4 + rand() * 5),
    };

    // ~4 workouts a week, never today (that one is yours).
    if (!today && rand() < 0.58) {
      const workout = getWorkout(rotation[Math.floor(rand() * rotation.length)]!)!;
      const seconds = Math.round(workout.minutes * 60 * (0.85 + rand() * 0.3));
      const volumeKg = workout.exercises.reduce(
        (sum, e) => sum + (e.kg && e.reps ? e.kg * e.reps * e.sets : 0),
        0
      );
      const finished = new Date(date);
      finished.setHours(7 + Math.floor(rand() * 12), Math.floor(rand() * 60));
      workouts.push({
        id: `demo-${key}`,
        workoutId: workout.id,
        name: workout.name,
        date: finished.toISOString(),
        seconds,
        setsDone: workout.exercises.reduce((n, e) => n + e.sets, 0),
        volumeKg: Math.round(volumeKg * (0.9 + i / 800)),
        calories: estimateCalories(workout.met, kg, seconds),
      });
    }

    if (i % 3 === 0) {
      kg = kg - 0.12 + (rand() - 0.5) * 0.5;
      weights.push({ date: key, kg: Math.round(kg * 10) / 10 });
    }
  }

  return {
    goals: DEFAULT_GOALS,
    settings: DEFAULT_SETTINGS,
    workouts: workouts.reverse(),
    days,
    weights,
  };
}

/* ------------------------------------------------------------------ store */

const STORAGE_KEY = 'pulse:v1';

interface FitnessContextValue {
  state: FitnessState;
  ready: boolean;
  today: DayLog;
  /** Today's workouts, newest first. */
  todaysWorkouts: WorkoutLog[];
  setDay: (patch: Partial<DayLog>, key?: string) => void;
  logWorkout: (log: Omit<WorkoutLog, 'id' | 'date'>) => WorkoutLog;
  deleteWorkout: (id: string) => void;
  logWeight: (kg: number) => void;
  setGoals: (patch: Partial<Goals>) => void;
  setSettings: (patch: Partial<Settings>) => void;
  resetDemo: () => void;
  clearAll: () => void;
}

const FitnessContext = createContext<FitnessContextValue | null>(null);

export function FitnessProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<FitnessState>(() => demoState());
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const saved = JSON.parse(raw) as Partial<FitnessState>;
          setState((s) => ({
            ...s,
            ...saved,
            goals: { ...DEFAULT_GOALS, ...saved.goals },
            settings: { ...DEFAULT_SETTINGS, ...saved.settings },
          }));
        }
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const setDay = useCallback((patch: Partial<DayLog>, key = dayKey()) => {
    setState((s) => ({
      ...s,
      days: { ...s.days, [key]: { ...(s.days[key] ?? { steps: 0, water: 0 }), ...patch } },
    }));
  }, []);

  const logWorkout = useCallback((log: Omit<WorkoutLog, 'id' | 'date'>) => {
    const entry: WorkoutLog = {
      ...log,
      id: `w-${Date.now().toString(36)}`,
      date: new Date().toISOString(),
    };
    setState((s) => ({ ...s, workouts: [entry, ...s.workouts] }));
    return entry;
  }, []);

  const deleteWorkout = useCallback((id: string) => {
    setState((s) => ({ ...s, workouts: s.workouts.filter((w) => w.id !== id) }));
  }, []);

  const logWeight = useCallback((kg: number) => {
    const key = dayKey();
    setState((s) => ({
      ...s,
      weights: [...s.weights.filter((w) => w.date !== key), { date: key, kg: Math.round(kg * 10) / 10 }],
    }));
  }, []);

  const setGoals = useCallback((patch: Partial<Goals>) => {
    setState((s) => ({ ...s, goals: { ...s.goals, ...patch } }));
  }, []);

  const setSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const resetDemo = useCallback(() => {
    setState((s) => ({ ...demoState(), goals: s.goals, settings: s.settings }));
  }, []);

  const clearAll = useCallback(() => {
    setState((s) => ({ goals: s.goals, settings: s.settings, workouts: [], days: {}, weights: [] }));
  }, []);

  const value = useMemo<FitnessContextValue>(() => {
    const key = dayKey();
    return {
      state,
      ready,
      today: state.days[key] ?? { steps: 0, water: 0 },
      todaysWorkouts: state.workouts.filter((w) => dayKey(new Date(w.date)) === key),
      setDay,
      logWorkout,
      deleteWorkout,
      logWeight,
      setGoals,
      setSettings,
      resetDemo,
      clearAll,
    };
  }, [state, ready, setDay, logWorkout, deleteWorkout, logWeight, setGoals, setSettings, resetDemo, clearAll]);

  return <FitnessContext.Provider value={value}>{children}</FitnessContext.Provider>;
}

export function useFitness(): FitnessContextValue {
  const ctx = useContext(FitnessContext);
  if (!ctx) throw new Error('useFitness must be used inside <FitnessProvider>');
  return ctx;
}

/* ------------------------------------------------------------- selectors */

/** Rough estimates for the rings: steps burn ~0.04 kcal each, 100 steps ≈ 1 active minute. */
export function todaysTotals(today: DayLog, todaysWorkouts: WorkoutLog[]) {
  const workoutKcal = todaysWorkouts.reduce((n, w) => n + w.calories, 0);
  const workoutMin = todaysWorkouts.reduce((n, w) => n + Math.round(w.seconds / 60), 0);
  return {
    calories: Math.round(today.steps * 0.04) + workoutKcal,
    activeMinutes: Math.round(today.steps / 100) + workoutMin,
  };
}

export function workoutsThisWeek(state: FitnessState, now: Date = new Date()): WorkoutLog[] {
  const start = startOfWeek(now).getTime();
  return state.workouts.filter((w) => new Date(w.date).getTime() >= start);
}

/** Consecutive days (ending today or yesterday) with at least one workout. */
export function currentStreak(state: FitnessState, now: Date = new Date()): number {
  const active = new Set(state.workouts.map((w) => dayKey(new Date(w.date))));
  let streak = 0;
  let cursor = active.has(dayKey(now)) ? now : addDays(now, -1);
  while (active.has(dayKey(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

