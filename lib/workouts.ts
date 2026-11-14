/**
 * The built-in workout library. Each workout is a list of exercises; an exercise is either
 * rep-based (sets × reps, optional load) or time-based (sets × seconds).
 */

export type WorkoutCategory = 'Strength' | 'Cardio' | 'HIIT' | 'Mobility';
export type WorkoutLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Exercise {
  name: string;
  sets: number;
  /** Reps per set (rep-based exercises). */
  reps?: number;
  /** Seconds per set (time-based exercises). */
  seconds?: number;
  /** Suggested load in kg; omitted for bodyweight work. */
  kg?: number;
}

export interface Workout {
  id: string;
  name: string;
  category: WorkoutCategory;
  level: WorkoutLevel;
  /** Planned length in minutes. */
  minutes: number;
  /** Metabolic equivalent, used for the calorie estimate. */
  met: number;
  color: string;
  description: string;
  exercises: Exercise[];
}

export const WORKOUTS: Workout[] = [
  {
    id: 'push',
    name: 'Upper Body Push',
    category: 'Strength',
    level: 'Intermediate',
    minutes: 45,
    met: 5,
    color: '#FF5A36',
    description: 'Chest, shoulders and triceps.',
    exercises: [
      { name: 'Bench Press', sets: 4, reps: 8, kg: 60 },
      { name: 'Overhead Press', sets: 3, reps: 10, kg: 35 },
      { name: 'Incline Dumbbell Press', sets: 3, reps: 10, kg: 22 },
      { name: 'Lateral Raise', sets: 3, reps: 15, kg: 8 },
      { name: 'Triceps Dips', sets: 3, reps: 12 },
    ],
  },
  {
    id: 'pull',
    name: 'Upper Body Pull',
    category: 'Strength',
    level: 'Intermediate',
    minutes: 45,
    met: 5,
    color: '#8B5CF6',
    description: 'Back and biceps.',
    exercises: [
      { name: 'Pull-ups', sets: 4, reps: 8 },
      { name: 'Barbell Row', sets: 4, reps: 8, kg: 50 },
      { name: 'Seated Cable Row', sets: 3, reps: 12, kg: 40 },
      { name: 'Face Pull', sets: 3, reps: 15, kg: 15 },
      { name: 'Hammer Curl', sets: 3, reps: 12, kg: 12 },
    ],
  },
  {
    id: 'legs',
    name: 'Leg Day',
    category: 'Strength',
    level: 'Advanced',
    minutes: 55,
    met: 6,
    color: '#F59E0B',
    description: 'Quads, hamstrings and glutes.',
    exercises: [
      { name: 'Back Squat', sets: 5, reps: 5, kg: 80 },
      { name: 'Romanian Deadlift', sets: 4, reps: 8, kg: 70 },
      { name: 'Walking Lunge', sets: 3, reps: 12, kg: 16 },
      { name: 'Leg Curl', sets: 3, reps: 12, kg: 35 },
      { name: 'Calf Raise', sets: 4, reps: 15, kg: 40 },
    ],
  },
  {
    id: 'full-body',
    name: 'Full Body Starter',
    category: 'Strength',
    level: 'Beginner',
    minutes: 30,
    met: 4.5,
    color: '#10B981',
    description: 'A simple whole-body session with bodyweight and light dumbbells.',
    exercises: [
      { name: 'Goblet Squat', sets: 3, reps: 10, kg: 12 },
      { name: 'Push-ups', sets: 3, reps: 10 },
      { name: 'Dumbbell Row', sets: 3, reps: 10, kg: 12 },
      { name: 'Glute Bridge', sets: 3, reps: 15 },
      { name: 'Plank', sets: 3, seconds: 30 },
    ],
  },
  {
    id: 'hiit-20',
    name: '20-Minute HIIT',
    category: 'HIIT',
    level: 'Intermediate',
    minutes: 20,
    met: 8,
    color: '#EF4444',
    description: '40 seconds on, 20 seconds off. No equipment.',
    exercises: [
      { name: 'Jumping Jacks', sets: 4, seconds: 40 },
      { name: 'Burpees', sets: 4, seconds: 40 },
      { name: 'Mountain Climbers', sets: 4, seconds: 40 },
      { name: 'Jump Squats', sets: 4, seconds: 40 },
      { name: 'High Knees', sets: 4, seconds: 40 },
    ],
  },
  {
    id: 'tempo-run',
    name: 'Tempo Run',
    category: 'Cardio',
    level: 'Intermediate',
    minutes: 35,
    met: 9.8,
    color: '#0EA5E9',
    description: 'Warm up, hold a comfortably hard pace, cool down.',
    exercises: [
      { name: 'Easy warm-up jog', sets: 1, seconds: 600 },
      { name: 'Tempo pace', sets: 1, seconds: 1200 },
      { name: 'Cool-down walk', sets: 1, seconds: 300 },
    ],
  },
  {
    id: 'cycle',
    name: 'Indoor Cycling',
    category: 'Cardio',
    level: 'Beginner',
    minutes: 30,
    met: 7,
    color: '#06B6D4',
    description: 'Steady ride with three short climbs.',
    exercises: [
      { name: 'Warm-up spin', sets: 1, seconds: 300 },
      { name: 'Climb', sets: 3, seconds: 240 },
      { name: 'Recovery spin', sets: 3, seconds: 120 },
      { name: 'Cool-down', sets: 1, seconds: 180 },
    ],
  },
  {
    id: 'mobility',
    name: 'Morning Mobility',
    category: 'Mobility',
    level: 'Beginner',
    minutes: 15,
    met: 2.5,
    color: '#A3E635',
    description: 'Loosen up hips, spine and shoulders.',
    exercises: [
      { name: "Cat-Cow", sets: 1, seconds: 60 },
      { name: "World's Greatest Stretch", sets: 2, seconds: 45 },
      { name: '90/90 Hip Switch', sets: 2, seconds: 45 },
      { name: 'Thoracic Rotation', sets: 2, seconds: 45 },
      { name: 'Deep Squat Hold', sets: 2, seconds: 45 },
    ],
  },
];

export const CATEGORIES: WorkoutCategory[] = ['Strength', 'Cardio', 'HIIT', 'Mobility'];

export function getWorkout(id: string): Workout | undefined {
  return WORKOUTS.find((w) => w.id === id);
}

export function totalSets(workout: Workout): number {
  return workout.exercises.reduce((n, e) => n + e.sets, 0);
}

/** Calories burned: MET × body weight (kg) × hours. */
export function estimateCalories(met: number, bodyKg: number, seconds: number): number {
  return Math.round(met * bodyKg * (seconds / 3600));
}

export function describeExercise(e: Exercise, unit: 'kg' | 'lb'): string {
  const amount = e.reps != null ? `${e.reps} reps` : formatSeconds(e.seconds ?? 0);
  const load = e.kg != null ? ` · ${formatWeight(e.kg, unit)}` : '';
  return `${e.sets} × ${amount}${load}`;
}

export function formatSeconds(total: number): string {
  if (total >= 60) {
    const m = Math.floor(total / 60);
    const s = total % 60;
    return s ? `${m}m ${s}s` : `${m} min`;
  }
  return `${total}s`;
}

export function formatClock(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export const KG_PER_LB = 0.45359237;

export function formatWeight(kg: number, unit: 'kg' | 'lb', digits = 0): string {
  const value = unit === 'kg' ? kg : kg / KG_PER_LB;
  return `${value.toFixed(digits)} ${unit}`;
}
