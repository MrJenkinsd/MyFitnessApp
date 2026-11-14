import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Confetti, type ConfettiHandle } from '@/components/ui/confetti';
import { Dialog } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/components/ui/toast';
import { useKit } from '@/lib/kit';
import { latestWeight, useFitness, type WorkoutLog } from '@/lib/store';
import {
  describeExercise,
  estimateCalories,
  formatClock,
  getWorkout,
  KG_PER_LB,
  totalSets,
  type Exercise,
} from '@/lib/workouts';

const REST_SECONDS = 60;

export default function WorkoutSession() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const workout = getWorkout(id ?? '');
  const { colors } = useKit();
  const insets = useSafeAreaInsets();
  const { state, logWorkout } = useFitness();
  const unit = state.settings.unit;
  const haptic = (fn: () => Promise<void>) => {
    if (state.settings.haptics && Platform.OS !== 'web') fn().catch(() => {});
  };

  // done[e][s] — whether set s of exercise e is ticked.
  const [done, setDone] = useState<boolean[][]>(() => workout?.exercises.map((e) => Array(e.sets).fill(false)) ?? []);
  const [running, setRunning] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [restLeft, setRestLeft] = useState(0);
  const [confirm, setConfirm] = useState<'finish' | 'discard' | null>(null);
  const [summary, setSummary] = useState<WorkoutLog | null>(null);
  const confetti = useRef<ConfettiHandle>(null);

  // One ticker drives both the session clock and the rest countdown.
  useEffect(() => {
    if (!running || summary) return;
    const t = setInterval(() => {
      setElapsed((s) => s + 1);
      setRestLeft((r) => {
        if (r === 1) haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
        return Math.max(0, r - 1);
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, summary]);

  const setsDone = useMemo(() => done.flat().filter(Boolean).length, [done]);

  if (!workout) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.foreground, fontSize: 17 }}>Workout not found.</Text>
        <Button onPress={() => router.back()}>Go back</Button>
      </View>
    );
  }

  const total = totalSets(workout);
  const bodyKg = latestWeight(state);
  const calories = estimateCalories(workout.met, bodyKg, elapsed);

  const toggleSet = (e: number, s: number, value: boolean) => {
    setDone((prev) => prev.map((row, i) => (i === e ? row.map((v, j) => (j === s ? value : v)) : row)));
    if (value) {
      haptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
      const isLast = setsDone + 1 === total;
      setRestLeft(isLast ? 0 : REST_SECONDS);
    }
  };

  const finish = () => {
    const volumeKg = workout.exercises.reduce(
      (sum, ex, e) => sum + done[e]!.filter(Boolean).length * (ex.kg && ex.reps ? ex.kg * ex.reps : 0),
      0
    );
    const log = logWorkout({
      workoutId: workout.id,
      name: workout.name,
      seconds: Math.max(elapsed, 60),
      setsDone,
      volumeKg,
      calories: estimateCalories(workout.met, bodyKg, Math.max(elapsed, 60)),
    });
    setSummary(log);
    setRestLeft(0);
    haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
    // Let the summary lay out before the burst.
    setTimeout(() => confetti.current?.burst({ origin: 'top', count: 120 }), 120);
  };

  const close = () => {
    if (summary || setsDone === 0) router.back();
    else setConfirm('discard');
  };

  if (summary) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.summary}>
          <View style={[styles.trophy, { backgroundColor: workout.color + '22' }]}>
            <Ionicons name="trophy" size={44} color={workout.color} />
          </View>
          <Text style={[styles.summaryTitle, { color: colors.foreground }]}>Workout complete</Text>
          <Text style={[styles.summarySub, { color: colors.mutedForeground }]}>{workout.name}</Text>
          <View style={styles.summaryGrid}>
            <SummaryStat label="Time" value={formatClock(summary.seconds)} />
            <SummaryStat label="Sets" value={`${summary.setsDone}/${total}`} />
            <SummaryStat label="Calories" value={`${summary.calories}`} />
            {summary.volumeKg > 0 ? (
              <SummaryStat
                label={`Volume (${unit})`}
                value={Math.round(unit === 'kg' ? summary.volumeKg : summary.volumeKg / KG_PER_LB).toLocaleString()}
              />
            ) : null}
          </View>
        </View>
        <View style={styles.footerPad}>
          <Button block pill size="lg" variant="accent" color={workout.color} onPress={() => router.back()}>
            Done
          </Button>
        </View>
        <Confetti ref={confetti} style={StyleSheet.absoluteFill} />
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      {/* Header: close · clock · pause */}
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <IconButton icon="close" label="Close workout" onPress={close} />
        <View style={styles.clockBox}>
          <Text style={[styles.clock, { color: colors.foreground }]} accessibilityLabel={`Elapsed ${formatClock(elapsed)}`}>
            {formatClock(elapsed)}
          </Text>
          <Text style={[styles.clockSub, { color: colors.mutedForeground }]}>
            {running ? `${calories} kcal` : 'Paused'}
          </Text>
        </View>
        <IconButton
          icon={running ? 'pause' : 'play'}
          label={running ? 'Pause' : 'Resume'}
          onPress={() => setRunning((r) => !r)}
        />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 110 }]}>
        <View style={{ gap: 6 }}>
          <Text style={[styles.title, { color: colors.foreground }]}>{workout.name}</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 15 }}>{workout.description}</Text>
        </View>
        <Progress
          value={setsDone}
          max={total}
          color={workout.color}
          label={`${setsDone} of ${total} sets`}
          showValue
          celebrate
        />

        {restLeft > 0 ? (
          <Card variant="outline" padding={14} accent={workout.color}>
            <View style={styles.rest}>
              <Ionicons name="hourglass-outline" size={20} color={workout.color} />
              <Text style={[styles.restText, { color: colors.foreground }]}>Rest · {formatClock(restLeft)}</Text>
              <Button size="sm" variant="ghost" onPress={() => setRestLeft(0)}>
                Skip
              </Button>
            </View>
          </Card>
        ) : null}

        {workout.exercises.map((ex, e) => (
          <ExerciseCard
            key={ex.name}
            index={e}
            exercise={ex}
            done={done[e]!}
            color={workout.color}
            unit={unit}
            onToggle={(s, v) => toggleSet(e, s, v)}
          />
        ))}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12, backgroundColor: colors.background, borderTopColor: colors.border }]}>
        <Button
          block
          pill
          size="lg"
          variant="accent"
          color={workout.color}
          disabled={setsDone === 0}
          onPress={() => setConfirm('finish')}
        >
          {setsDone === total ? 'Finish workout' : `Finish early · ${setsDone}/${total}`}
        </Button>
      </View>

      <Dialog
        open={confirm != null}
        onOpenChange={(open) => !open && setConfirm(null)}
        variant={confirm === 'discard' ? 'destructive' : 'default'}
        title={confirm === 'discard' ? 'Discard this workout?' : 'Finish workout?'}
        description={
          confirm === 'discard'
            ? `You've completed ${setsDone} sets. They won't be saved.`
            : `${setsDone} of ${total} sets in ${formatClock(elapsed)}.`
        }
        confirmLabel={confirm === 'discard' ? 'Discard' : 'Save workout'}
        cancelLabel={confirm === 'discard' ? 'Keep going' : 'Not yet'}
        onConfirm={() => {
          if (confirm === 'discard') {
            toast('Workout discarded');
            router.back();
          } else {
            finish();
          }
          setConfirm(null);
        }}
      />
    </View>
  );
}

function ExerciseCard(props: {
  index: number;
  exercise: Exercise;
  done: boolean[];
  color: string;
  unit: 'kg' | 'lb';
  onToggle: (set: number, value: boolean) => void;
}) {
  const { exercise, done, color } = props;
  const complete = done.every(Boolean);
  return (
    <Card padding={16} gap={14}>
      <View style={styles.exHead}>
        <View style={{ flex: 1, gap: 2 }}>
          <CardTitle>{exercise.name}</CardTitle>
          <CardDescription>{describeExercise(exercise, props.unit)}</CardDescription>
        </View>
        {complete ? (
          <Badge variant="soft" tone="success" size="sm">
            Done
          </Badge>
        ) : null}
      </View>
      <View style={styles.sets}>
        {done.map((checked, s) => (
          <Checkbox
            key={s}
            shape="circle"
            size={26}
            accent={color}
            checked={checked}
            onChange={(v) => props.onToggle(s, v)}
            label={`Set ${s + 1}`}
            style={styles.set}
          />
        ))}
      </View>
    </Card>
  );
}

function IconButton({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  const { colors } = useKit();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.iconBtn, { backgroundColor: colors.muted, opacity: pressed ? 0.7 : 1 }]}
    >
      <Ionicons name={icon} size={20} color={colors.foreground} />
    </Pressable>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  const { colors } = useKit();
  return (
    <View style={[styles.stat, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  clockBox: { flex: 1, alignItems: 'center' },
  clock: { fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  clockSub: { fontSize: 13, fontWeight: '500' },
  content: { padding: 16, gap: 14, width: '100%', maxWidth: 720, alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  rest: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  restText: { flex: 1, fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  exHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  sets: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  set: { width: '50%' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  summary: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 8 },
  trophy: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  summaryTitle: { fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  summarySub: { fontSize: 16, marginBottom: 16 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', maxWidth: 420 },
  stat: { width: 150, paddingVertical: 16, borderRadius: 18, alignItems: 'center', borderWidth: StyleSheet.hairlineWidth },
  statValue: { fontSize: 24, fontWeight: '700', fontVariant: ['tabular-nums'] },
  statLabel: { fontSize: 13, marginTop: 2 },
  footerPad: { paddingHorizontal: 16, width: '100%', maxWidth: 720, alignSelf: 'center' },
});
