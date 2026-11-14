import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AreaSeriesChart, BarSeriesChart, CalendarHeatmap, GoalBars, StatCard } from 'expo-charts';

import { Screen, SectionTitle } from '@/components/Screen';
import { Button } from '@/components/ui/button';
import { Card, CardDescription } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { ListGroup, ListItem } from '@/components/ui/list-item';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { toast } from '@/components/ui/toast';
import {
  addDays,
  currentStreak,
  dayKey,
  latestWeight,
  startOfWeek,
  useFitness,
  workoutsThisWeek,
} from '@/lib/store';
import { METRIC } from '@/lib/theme';
import { formatClock, KG_PER_LB } from '@/lib/workouts';

const RANGES = { '1M': 30, '3M': 90, All: 3650 } as const;
type Range = keyof typeof RANGES;

export default function ProgressScreen() {
  const { state, logWeight } = useFitness();
  const { goals, settings, workouts } = state;
  const unit = settings.unit;
  const toUnit = (kg: number) => Math.round((unit === 'kg' ? kg : kg / KG_PER_LB) * 10) / 10;

  const [range, setRange] = useState<Range>('1M');
  const [weightOpen, setWeightOpen] = useState(false);
  const [weightText, setWeightText] = useState('');
  const [weightError, setWeightError] = useState<string>();

  const stats = useMemo(() => {
    const now = new Date();
    const inWindow = (from: number, to: number) =>
      workouts.filter((w) => {
        const t = new Date(w.date).getTime();
        return t >= addDays(now, -from).getTime() && t < addDays(now, -to).getTime();
      });
    const last30 = inWindow(30, -1);
    const prev30 = inWindow(60, 30);

    // Minutes trained per day, for the heatmap.
    const minutesByDay: Record<string, number> = {};
    for (const w of workouts) {
      const k = dayKey(new Date(w.date));
      minutesByDay[k] = (minutesByDay[k] ?? 0) + Math.round(w.seconds / 60);
    }

    // Lifting volume per week, last 6 weeks.
    const monday = startOfWeek(now);
    const volume = Array.from({ length: 6 }, (_, i) => {
      const start = addDays(monday, (i - 5) * 7);
      const end = addDays(start, 7);
      const kg = workouts
        .filter((w) => {
          const t = new Date(w.date).getTime();
          return t >= start.getTime() && t < end.getTime();
        })
        .reduce((n, w) => n + w.volumeKg, 0);
      return { week: i === 5 ? 'This wk' : start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), volume: toUnit(kg) };
    });

    // 7-day averages for the goal bars.
    const days7 = Array.from({ length: 7 }, (_, i) => state.days[dayKey(addDays(now, -i))]);
    const avg = (pick: (d: { steps: number; water: number }) => number) =>
      Math.round(days7.reduce((n, d) => n + (d ? pick(d) : 0), 0) / 7);

    const longest = [...workouts].sort((a, b) => b.seconds - a.seconds)[0];
    const hottest = [...workouts].sort((a, b) => b.calories - a.calories)[0];
    const totalKcal = workouts.reduce((n, w) => n + w.calories, 0);

    return {
      last30: last30.length,
      delta: prev30.length ? Math.round(((last30.length - prev30.length) / prev30.length) * 100) : undefined,
      perWeek: Array.from({ length: 8 }, (_, i) => {
        const start = addDays(monday, (i - 7) * 7).getTime();
        const end = start + 7 * 864e5;
        return workouts.filter((w) => {
          const t = new Date(w.date).getTime();
          return t >= start && t < end;
        }).length;
      }),
      heatmap: Object.entries(minutesByDay).map(([date, value]) => ({ date, value })),
      volume,
      avgSteps: avg((d) => d.steps),
      avgWater: avg((d) => d.water),
      longest,
      hottest,
      totalKcal,
    };
    // toUnit only depends on unit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workouts, state.days, unit]);

  const cutoff = dayKey(addDays(new Date(), -RANGES[range]));
  const weightData = state.weights.filter((w) => w.date >= cutoff).map((w) => ({
    day: new Date(w.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    weight: toUnit(w.kg),
  }));
  const current = latestWeight(state);
  const first = state.weights.find((w) => w.date >= cutoff)?.kg ?? current;

  const saveWeight = () => {
    const n = Number(weightText.replace(',', '.'));
    const kg = unit === 'kg' ? n : n * KG_PER_LB;
    if (!Number.isFinite(n) || kg < 25 || kg > 350) {
      setWeightError(`Enter a weight in ${unit}`);
      return false;
    }
    logWeight(kg);
    toast.success('Weight logged', { description: `${n} ${unit}` });
    setWeightOpen(false);
    return true;
  };

  return (
    <Screen eyebrow="Last 30 days" title="Progress">
      <View style={styles.row}>
        <StatCard
          style={styles.flex}
          size="sm"
          title="Streak"
          value={pluralDays(currentStreak(state))}
          color={METRIC.move}
          caption="Days in a row with a workout"
        />
        <StatCard
          style={styles.flex}
          size="sm"
          title="Workouts"
          value={stats.last30}
          delta={stats.delta}
          color={METRIC.active}
          trend={stats.perWeek}
          trendType="bars"
        />
      </View>

      <SectionTitle>Weekly goals</SectionTitle>
      <Card padding={18}>
        <GoalBars
          data={[
            { label: 'Workouts this week', value: workoutsThisWeek(state).length, target: goals.workoutsPerWeek, color: METRIC.move },
            { label: 'Avg. daily steps', value: stats.avgSteps, target: goals.steps, color: METRIC.steps },
            { label: 'Avg. glasses of water', value: stats.avgWater, target: goals.water, color: METRIC.water },
          ]}
          formatValue={(v) => v.toLocaleString()}
        />
      </Card>

      <SectionTitle>Training days</SectionTitle>
      <Card padding={18} gap={10}>
        <CalendarHeatmap
          data={stats.heatmap}
          mode="weeks"
          weeks={12}
          startOnMonday
          color={METRIC.move}
          formatValue={(v) => `${v} min`}
        />
        <CardDescription>Each square is a day, shaded by minutes trained.</CardDescription>
      </Card>

      <SectionTitle
        right={
          <Button size="sm" variant="soft" pill onPress={() => { setWeightText(String(toUnit(current))); setWeightError(undefined); setWeightOpen(true); }}>
            Log weight
          </Button>
        }
      >
        Body weight
      </SectionTitle>
      <Card padding={16} gap={12}>
        <SegmentedControl
          options={Object.keys(RANGES)}
          value={range}
          onValueChange={(v) => setRange(v as Range)}
          size="sm"
          fullWidth
          accessibilityLabel="Weight chart range"
        />
        <View style={styles.row}>
          <StatCard
            style={styles.flex}
            variant="plain"
            size="sm"
            title="Current"
            value={`${toUnit(current)} ${unit}`}
            delta={first ? Math.round(((current - first) / first) * 1000) / 10 : undefined}
            invertDelta
          />
          <StatCard
            style={styles.flex}
            variant="plain"
            size="sm"
            title="Goal"
            value={`${toUnit(goals.weightKg)} ${unit}`}
            caption={`${Math.abs(toUnit(current - goals.weightKg))} ${unit} to go`}
          />
        </View>
        <AreaSeriesChart
          data={weightData}
          config={{ weight: { label: `Weight (${unit})`, color: METRIC.weight } }}
          xKey="day"
          height={200}
          yDomain={['auto', 'auto']}
          referenceLines={[{ value: toUnit(goals.weightKg), label: 'Goal', color: METRIC.active }]}
          showYAxis
          activeIndex={weightData.length - 1}
          emptyText="Log your weight to start the chart"
          formatValue={(v) => `${v} ${unit}`}
        />
      </Card>

      <SectionTitle>Weekly lifting volume</SectionTitle>
      <Card padding={16}>
        <BarSeriesChart
          data={stats.volume}
          config={{ volume: { label: `Volume (${unit})`, color: METRIC.move } }}
          xKey="week"
          height={200}
          radius={8}
          formatValue={(v) => `${Math.round(v).toLocaleString()} ${unit}`}
        />
      </Card>

      <SectionTitle>Personal bests</SectionTitle>
      <ListGroup>
        <ListItem
          icon="star"
          iconColor="#F59E0B"
          title="Longest session"
          subtitle={stats.longest?.name ?? '—'}
          value={stats.longest ? formatClock(stats.longest.seconds) : '—'}
        />
        <ListItem
          icon="heart"
          iconColor={METRIC.move}
          title="Most calories"
          subtitle={stats.hottest?.name ?? '—'}
          value={stats.hottest ? `${stats.hottest.calories} kcal` : '—'}
        />
        <ListItem
          icon="globe"
          iconColor={METRIC.steps}
          title="All-time burn"
          subtitle={`${workouts.length} workouts`}
          value={`${stats.totalKcal.toLocaleString()} kcal`}
        />
      </ListGroup>

      <Dialog
        open={weightOpen}
        onOpenChange={setWeightOpen}
        title="Log today's weight"
        description="Weigh in at the same time each day for the clearest trend."
        prompt={{
          value: weightText,
          onChangeText: (t) => {
            setWeightText(t);
            setWeightError(undefined);
          },
          keyboardType: 'decimal-pad',
          label: `Weight (${unit})`,
          selectTextOnFocus: true,
        }}
        error={weightError}
        confirmLabel="Save"
        onConfirm={saveWeight}
      />
    </Screen>
  );
}

function pluralDays(n: number) {
  return `${n} ${n === 1 ? 'day' : 'days'}`;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
});
