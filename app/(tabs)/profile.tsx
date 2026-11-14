import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Screen, SectionTitle } from '@/components/Screen';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { ListGroup, ListItem } from '@/components/ui/list-item';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Slider } from '@/components/ui/slider';
import { Stepper } from '@/components/ui/stepper';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { useKit } from '@/lib/kit';
import { useFitness, type Settings } from '@/lib/store';
import { ACCENT } from '@/lib/theme';
import { KG_PER_LB } from '@/lib/workouts';

type Confirm = 'reset' | 'clear' | null;

export default function ProfileScreen() {
  const { colors } = useKit();
  const { state, setGoals, setSettings, resetDemo, clearAll } = useFitness();
  const { goals, settings } = state;
  const [nameOpen, setNameOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState(settings.name);
  const [confirm, setConfirm] = useState<Confirm>(null);

  const unit = settings.unit;
  const goalWeight = Math.round(unit === 'kg' ? goals.weightKg : goals.weightKg / KG_PER_LB);

  return (
    <Screen title="You">
      <Card padding={18} onPress={() => { setNameDraft(settings.name); setNameOpen(true); }} accessibilityLabel="Edit your name">
        <View style={styles.profile}>
          <View style={[styles.avatar, { backgroundColor: ACCENT }]}>
            <Text style={styles.avatarText}>{initials(settings.name)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.foreground }]}>{settings.name}</Text>
            <Text style={{ color: colors.mutedForeground }}>
              {state.workouts.length} workouts logged · tap to edit
            </Text>
          </View>
        </View>
      </Card>

      <SectionTitle>Daily goals</SectionTitle>
      <Card padding={18} gap={22}>
        <GoalSlider
          label="Steps"
          value={goals.steps}
          min={2000}
          max={25000}
          step={500}
          format={(v) => v.toLocaleString()}
          onChange={(steps) => setGoals({ steps })}
        />
        <GoalSlider
          label="Move (active calories)"
          value={goals.calories}
          min={200}
          max={1500}
          step={50}
          format={(v) => `${v} kcal`}
          onChange={(calories) => setGoals({ calories })}
        />
        <GoalSlider
          label="Active minutes"
          value={goals.activeMinutes}
          min={10}
          max={180}
          step={5}
          format={(v) => `${v} min`}
          onChange={(activeMinutes) => setGoals({ activeMinutes })}
        />
        <Stepper
          label="Water"
          description="Glasses (250 ml) per day"
          variant="filled"
          value={goals.water}
          min={1}
          max={20}
          onValueChange={(water) => setGoals({ water })}
        />
        <Stepper
          label="Workouts per week"
          variant="filled"
          value={goals.workoutsPerWeek}
          min={1}
          max={14}
          onValueChange={(workoutsPerWeek) => setGoals({ workoutsPerWeek })}
        />
        <Stepper
          label="Goal weight"
          variant="filled"
          value={goalWeight}
          min={unit === 'kg' ? 30 : 66}
          max={unit === 'kg' ? 250 : 550}
          suffix={` ${unit}`}
          onValueChange={(v) => setGoals({ weightKg: unit === 'kg' ? v : v * KG_PER_LB })}
        />
      </Card>

      <SectionTitle>Preferences</SectionTitle>
      <Card padding={18} gap={18}>
        <Field label="Units">
          <SegmentedControl
            options={[
              { value: 'kg', label: 'Kilograms' },
              { value: 'lb', label: 'Pounds' },
            ]}
            value={unit}
            onValueChange={(v) => setSettings({ unit: v as Settings['unit'] })}
            fullWidth
            size="sm"
          />
        </Field>
        <Field label="Appearance">
          <SegmentedControl
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
            value={settings.theme}
            onValueChange={(v) => setSettings({ theme: v as Settings['theme'] })}
            fullWidth
            size="sm"
          />
        </Field>
        <Switch
          label="Haptics"
          description="Feel a tick when scrubbing charts and finishing sets"
          value={settings.haptics}
          onValueChange={(haptics) => setSettings({ haptics })}
        />
      </Card>

      <SectionTitle>Data</SectionTitle>
      <ListGroup footer="Everything is stored on this device only.">
        <ListItem icon="star" title="Load demo history" chevron onPress={() => setConfirm('reset')} />
        <ListItem icon="trash" title="Clear all activity" destructive onPress={() => setConfirm('clear')} />
      </ListGroup>

      <Dialog
        open={nameOpen}
        onOpenChange={setNameOpen}
        title="Your name"
        prompt={{ value: nameDraft, onChangeText: setNameDraft, placeholder: 'Name', autoCapitalize: 'words', maxLength: 24 }}
        confirmLabel="Save"
        onConfirm={(value) => {
          const name = value.trim();
          if (!name) return false;
          setSettings({ name });
        }}
      />

      <Dialog
        open={confirm != null}
        onOpenChange={(open) => !open && setConfirm(null)}
        variant={confirm === 'clear' ? 'destructive' : 'default'}
        title={confirm === 'clear' ? 'Clear all activity?' : 'Load demo history?'}
        description={
          confirm === 'clear'
            ? 'Workouts, steps, water and weight entries will be deleted. Goals and settings stay.'
            : 'Replaces your activity with twelve weeks of sample data. Goals and settings stay.'
        }
        confirmLabel={confirm === 'clear' ? 'Clear' : 'Load'}
        onConfirm={() => {
          if (confirm === 'clear') {
            clearAll();
            toast('Activity cleared');
          } else {
            resetDemo();
            toast.success('Demo history loaded');
          }
          setConfirm(null);
        }}
      />
    </Screen>
  );
}

function GoalSlider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const { colors } = useKit();
  // Local value while dragging; the store (and storage) only updates on release.
  const [draft, setDraft] = useState<number | null>(null);
  const shown = draft ?? props.value;
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.sliderHead}>
        <Text style={[styles.fieldLabel, { color: colors.foreground }]}>{props.label}</Text>
        <Text style={[styles.sliderValue, { color: colors.mutedForeground }]}>{props.format(shown)}</Text>
      </View>
      <Slider
        value={shown}
        min={props.min}
        max={props.max}
        step={props.step}
        showValue="never"
        onValueChange={setDraft}
        onSlidingComplete={(v) => {
          setDraft(null);
          props.onChange(v);
        }}
        accessibilityLabel={`${props.label} goal`}
      />
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const { colors } = useKit();
  return (
    <View style={{ gap: 8 }}>
      <Text style={[styles.fieldLabel, { color: colors.foreground }]}>{label}</Text>
      {children}
    </View>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  name: { fontSize: 20, fontWeight: '700' },
  fieldLabel: { fontSize: 15.5, fontWeight: '500' },
  sliderHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sliderValue: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
