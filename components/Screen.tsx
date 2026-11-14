import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKit } from '@/lib/kit';
import { useTabBarInset, useTabBarScroll } from '@/lib/tab-bar';

interface ScreenProps {
  title: string;
  /** Small line above the title (e.g. today's date). */
  eyebrow?: string;
  /** Element on the right of the title row. */
  action?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * A tab screen: large title, scrolls under the floating tab bar and collapses it on scroll.
 * Content sits in a centred column so tablets don't stretch the cards edge to edge.
 */
export function Screen({ title, eyebrow, action, children }: ScreenProps) {
  const { colors } = useKit();
  const insets = useSafeAreaInsets();
  const onScroll = useTabBarScroll();
  const bottom = useTabBarInset(24);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: bottom }]}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={onScroll}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          {eyebrow ? <Text style={[styles.eyebrow, { color: colors.mutedForeground }]}>{eyebrow}</Text> : null}
          <Text style={[styles.title, { color: colors.foreground }]} accessibilityRole="header">
            {title}
          </Text>
        </View>
        {action}
      </View>
      {children}
    </ScrollView>
  );
}

export function SectionTitle({ children, right }: { children: string; right?: React.ReactNode }) {
  const { colors } = useKit();
  return (
    <View style={styles.sectionRow}>
      <Text style={[styles.section, { color: colors.foreground }]} accessibilityRole="header">
        {children}
      </Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, gap: 14, width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 4, gap: 12 },
  eyebrow: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { fontSize: 34, fontWeight: '700', letterSpacing: -0.8, marginTop: 2 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  section: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
});
