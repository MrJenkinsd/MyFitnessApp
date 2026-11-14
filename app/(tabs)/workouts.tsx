import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Screen, SectionTitle } from '@/components/Screen';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { ChipGroup } from '@/components/ui/chip-group';
import { Dialog } from '@/components/ui/dialog';
import { ListGroup, ListItem } from '@/components/ui/list-item';
import { toast } from '@/components/ui/toast';
import { categoryIcon } from '@/lib/icons';
import { useKit } from '@/lib/kit';
import { useFitness, type WorkoutLog } from '@/lib/store';
import { CATEGORIES, formatClock, getWorkout, totalSets, WORKOUTS } from '@/lib/workouts';

const LEVEL_TONE = { Beginner: 'success', Intermediate: 'warning', Advanced: 'danger' } as const;

export default function WorkoutsScreen() {
  const { colors } = useKit();
  const { state, deleteWorkout } = useFitness();
  const [filter, setFilter] = useState<string[]>(['All']);
  const [pendingDelete, setPendingDelete] = useState<WorkoutLog | null>(null);

  const category = filter[0] ?? 'All';
  const list = category === 'All' ? WORKOUTS : WORKOUTS.filter((w) => w.category === category);
  const history = state.workouts.slice(0, 12);

  return (
    <Screen eyebrow={`${WORKOUTS.length} workouts`} title="Workouts">
      <ChipGroup
        options={['All', ...CATEGORIES].map((value) => ({
          value,
          label: value,
          count: value === 'All' ? WORKOUTS.length : WORKOUTS.filter((w) => w.category === value).length,
        }))}
        value={filter}
        onValueChange={(v) => setFilter(v.length ? v : ['All'])}
        scrollable
        contentInset={0}
        accessibilityLabel="Filter by category"
      />

      {list.map((w) => (
        <Card
          key={w.id}
          padding={16}
          gap={12}
          highlight="border"
          accent={w.color}
          onPress={() => router.push(`/workout/${w.id}`)}
          accessibilityLabel={`${w.name}, ${w.minutes} minutes, ${w.level}`}
        >
          <View style={styles.row}>
            <View style={[styles.iconTile, { backgroundColor: w.color + '22' }]}>
              <Ionicons name={categoryIcon(w)} size={22} color={w.color} />
            </View>
            <View style={styles.flex}>
              <CardTitle>{w.name}</CardTitle>
              <CardDescription numberOfLines={1}>{w.description}</CardDescription>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
          </View>
          <View style={styles.metaRow}>
            <Meta icon="time-outline" text={`${w.minutes} min`} />
            <Meta icon="layers-outline" text={`${totalSets(w)} sets`} />
            <View style={styles.flex} />
            <Badge size="sm" variant="soft" tone={LEVEL_TONE[w.level]}>
              {w.level}
            </Badge>
          </View>
        </Card>
      ))}

      <SectionTitle>History</SectionTitle>
      {history.length ? (
        <ListGroup footer="Long-press a workout to delete it.">
          {history.map((log) => {
            const w = getWorkout(log.workoutId);
            return (
              <ListItem
                key={log.id}
                title={log.name}
                subtitle={`${formatDate(log.date)} · ${formatClock(log.seconds)}`}
                value={`${log.calories} kcal`}
                leading={
                  <View style={[styles.smallTile, { backgroundColor: (w?.color ?? colors.accent) + '22' }]}>
                    <Ionicons name={w ? categoryIcon(w) : 'barbell'} size={16} color={w?.color ?? colors.accent} />
                  </View>
                }
                onLongPress={() => setPendingDelete(log)}
              />
            );
          })}
        </ListGroup>
      ) : (
        <Card variant="outline" padding={18}>
          <Text style={{ color: colors.mutedForeground }}>Finished workouts will show up here.</Text>
        </Card>
      )}

      <Dialog
        open={pendingDelete != null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        variant="destructive"
        title="Delete workout?"
        description={pendingDelete ? `${pendingDelete.name} on ${formatDate(pendingDelete.date)} will be removed.` : ''}
        confirmLabel="Delete"
        onConfirm={() => {
          if (pendingDelete) {
            deleteWorkout(pendingDelete.id);
            toast('Workout deleted');
          }
          setPendingDelete(null);
        }}
      />
    </Screen>
  );
}

function Meta({ icon, text }: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string }) {
  const { colors } = useKit();
  return (
    <View style={styles.meta}>
      <Ionicons name={icon} size={14} color={colors.mutedForeground} />
      <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{text}</Text>
    </View>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  iconTile: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  smallTile: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 13, fontWeight: '500' },
});
