import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityRings, PillBarChart, StatCard } from 'expo-charts';

import { Screen, SectionTitle } from '@/components/Screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { ListGroup, ListItem } from '@/components/ui/list-item';
import { Progress } from '@/components/ui/progress';
import { Stepper } from '@/components/ui/stepper';
import {
  addDays,
  dayKey,
  startOfWeek,
  todaysTotals,
  useFitness,
  workoutsThisWeek,
  type FitnessState,
} from '@/lib/store';
import { METRIC } from '@/lib/theme';
import { categoryIcon } from '@/lib/icons';
import { formatClock, totalSets, WORKOUTS, type Workout } from '@/lib/workouts';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function TodayScreen() {
  const { state, today, todaysWorkouts, setDay } = useFitness();
  const { goals } = state;
  const totals = todaysTotals(today, todaysWorkouts);
  const thisWeek = workoutsThisWeek(state);
  const suggestion = useMemo(() => suggestWorkout(state), [state]);

  // Steps for each day of the current week (Mon → Sun), 0 for days still ahead.
  const monday = startOfWeek();
  const week = WEEKDAYS.map((label, i) => ({
    label,
    value: state.days[dayKey(addDays(monday, i))]?.steps ?? 0,
  }));
  const todayIndex = (new Date().getDay() + 6) % 7;

  const last7 = Array.from({ length: 7 }, (_, i) => state.days[dayKey(addDays(new Date(), i - 6))]?.steps ?? 0);
  const avg7 = Math.round(last7.reduce((a, b) => a + b, 0) / 7);

  return (
    <Screen eyebrow={formatToday()} title={`${greeting()}, ${state.settings.name}`}>
      <Card padding={18}>
        <ActivityRings
          size={148}
          thickness={16}
          legend="right"
          rings={[
            { label: 'Move', value: totals.calories, max: goals.calories, unit: 'kcal', color: METRIC.move },
            { label: 'Active', value: totals.activeMinutes, max: goals.activeMinutes, unit: 'min', color: METRIC.active },
            { label: 'Steps', value: today.steps, max: goals.steps, color: METRIC.steps },
          ]}
          formatValue={(v) => Math.round(v).toLocaleString()}
        />
      </Card>

      <View style={styles.row}>
        <StatCard
          style={styles.flex}
          size="sm"
          title="Steps · 7-day avg"
          value={avg7.toLocaleString()}
          color={METRIC.steps}
          trend={last7}
          trendType="bars"
        />
        <StatCard
          style={styles.flex}
          size="sm"
          title="Workouts this week"
          value={`${thisWeek.length} / ${goals.workoutsPerWeek}`}
          color={METRIC.move}
          caption={thisWeek.length >= goals.workoutsPerWeek ? 'Goal reached 🎉' : `${goals.workoutsPerWeek - thisWeek.length} to go`}
        />
      </View>

      <SectionTitle>Up next</SectionTitle>
      <Card
        padding={18}
        gap={12}
        highlight="spotlight"
        accent={suggestion.color}
      >
        <View style={styles.rowCenter}>
          <View style={[styles.iconTile, { backgroundColor: suggestion.color + '22' }]}>
            <Ionicons name={categoryIcon(suggestion)} size={24} color={suggestion.color} />
          </View>
          <View style={styles.flex}>
            <CardTitle>{suggestion.name}</CardTitle>
            <CardDescription>
              {suggestion.minutes} min · {suggestion.exercises.length} exercises · {totalSets(suggestion)} sets
            </CardDescription>
          </View>
          <Badge variant="soft" color={suggestion.color}>
            {suggestion.category}
          </Badge>
        </View>
        <Button block pill variant="accent" color={suggestion.color} onPress={() => router.push(`/workout/${suggestion.id}`)}>
          Start workout
        </Button>
      </Card>

      <SectionTitle>Hydration</SectionTitle>
      <Card padding={18} gap={14}>
        <Stepper
          variant="filled"
          accent={METRIC.water}
          value={today.water}
          min={0}
          max={20}
          onValueChange={(water) => setDay({ water })}
          label="Glasses of water"
          description={`Goal ${goals.water} · 250 ml each`}
        />
        <Progress value={today.water} max={goals.water} color={METRIC.water} celebrate />
      </Card>

      <SectionTitle>Steps this week</SectionTitle>
      <Card padding={18} gap={14}>
        <PillBarChart
          data={week}
          height={150}
          max={Math.max(goals.steps, ...week.map((d) => d.value))}
          activeGradient={['#7DD3FC', METRIC.steps]}
          defaultIndex={todayIndex}
          dimAfter={todayIndex}
          activeDot
          track
          formatValue={(v) => `${v.toLocaleString()} steps`}
        />
        <Stepper
          accent={METRIC.steps}
          value={today.steps}
          step={500}
          min={0}
          max={100000}
          onValueChange={(steps) => setDay({ steps })}
          format={(v) => v.toLocaleString()}
          label="Steps today"
          description="Hold + to add faster"
        />
      </Card>

      <SectionTitle>Today&apos;s activity</SectionTitle>
      {todaysWorkouts.length ? (
        <ListGroup>
          {todaysWorkouts.map((w) => (
            <ListItem
              key={w.id}
              title={w.name}
              subtitle={`${formatClock(w.seconds)} · ${w.setsDone} sets`}
              value={`${w.calories} kcal`}
              icon={({ color, size }) => <Ionicons name="checkmark-circle" size={size} color={color} />}
              iconColor={METRIC.active}
            />
          ))}
        </ListGroup>
      ) : (
        <Card variant="outline" padding={18}>
          <CardDescription>No workouts logged yet today. Your next one is waiting above.</CardDescription>
        </Card>
      )}
    </Screen>
  );
}

/** The workout you've done least recently — keeps the routine balanced. */
function suggestWorkout(state: FitnessState): Workout {
  const lastDone = new Map<string, number>();
  for (const log of state.workouts) {
    const t = new Date(log.date).getTime();
    if (t > (lastDone.get(log.workoutId) ?? 0)) lastDone.set(log.workoutId, t);
  }
  return [...WORKOUTS].sort((a, b) => (lastDone.get(a.id) ?? 0) - (lastDone.get(b.id) ?? 0))[0]!;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening';
}

function formatToday() {
  return new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  iconTile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
