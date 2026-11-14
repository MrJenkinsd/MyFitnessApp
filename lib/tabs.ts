import type { ImageSourcePropType } from 'react-native';

import type { TabIconPreset } from '@/lib/tab-icons';

export {
  asFamily,
  ICON_SETS,
  iconFont,
  icoMoon,
  resolveIconLibrary,
  resolveIconNames,
} from '@/lib/tab-icons';
export type { IconSetName, TabIconPreset } from '@/lib/tab-icons';

/**
 * Edit this file only — tabs, labels, icons, colors, and screen copy.
 * Each tab needs a route file: app/(tabs)/{name}.tsx — `npx @expokit/cli@latest update`
 * creates a missing one.
 *
 * Icons (pick one per tab):
 *   icon: { set: 'Ionicons', name: 'home-outline', selected: 'home' }
 *   library + iconName (any package with getImageSource)
 *   src: require('../assets/icon.png') — or { default, selected }. SVG kits (Hugeicons, Lucide,
 *     Tabler): npx @expokit/cli@latest icons --from hugeicons --names Home01Icon --out assets/tab-icons
 */

export interface TabItem {
  /** Route name — file under (tabs)/ must match (e.g. index, explore) */
  name: string;
  title: string;
  description?: string;
  accent?: string;
  hidden?: boolean;
  hiddenLabel?: boolean;
  badge?: string;
  sf?: string | { default: string; selected: string };
  /** Preset — no import needed */
  icon?: TabIconPreset;
  /** Advanced — any icon-font module or iconFont() / icoMoon() */
  library?: unknown;
  iconName?: string;
  iconSelected?: string;
  src?:
    | ImageSourcePropType
    | { default: ImageSourcePropType; selected: ImageSourcePropType };
}

export const TAB_BAR = {
  /** 'automatic' | 'never' | 'onScrollDown' | 'onScrollUp' — the glass fallback supports all but 'automatic' (treated as onScrollDown). */
  minimizeBehavior: 'onScrollDown' as 'automatic' | 'never' | 'onScrollDown' | 'onScrollUp',
  /**
   * What to show where Liquid Glass is unavailable (iOS 18 and older, Android, web):
   *   'glass'  → floating blur pill that looks and collapses like Liquid Glass (default)
   *   'native' → plain system tab bar (UITabBar / Material bottom navigation)
   */
  legacy: 'glass' as 'glass' | 'native',
  /** 'auto' | 'selected' | 'labeled' | 'unlabeled' */
  labelVisibilityMode: 'labeled' as 'auto' | 'selected' | 'labeled' | 'unlabeled',
  /** null = transparent — only the floating glass pill shows (no solid bar fill). */
  backgroundColor: null as null,
  colors: {
    tint: { light: '#FF5A36', dark: '#FF6B4A' },
    inactive: { light: 'rgba(60,60,67,0.6)', dark: 'rgba(235,235,245,0.6)' },
  },
  labelStyle: {
    fontSize: 10,
    fontWeight: '400' as const,
    selectedFontWeight: '500' as const,
  },
};

export const TABS: TabItem[] = [
  {
    name: 'index',
    title: 'Today',
    sf: { default: 'flame', selected: 'flame.fill' },
    icon: { set: 'Ionicons', name: 'flame-outline', selected: 'flame' },
  },
  {
    name: 'workouts',
    title: 'Workouts',
    sf: { default: 'dumbbell', selected: 'dumbbell.fill' },
    icon: { set: 'Ionicons', name: 'barbell-outline', selected: 'barbell' },
  },
  {
    name: 'progress',
    title: 'Progress',
    sf: { default: 'chart.bar', selected: 'chart.bar.fill' },
    icon: { set: 'Ionicons', name: 'stats-chart-outline', selected: 'stats-chart' },
  },
  {
    name: 'profile',
    title: 'You',
    sf: { default: 'person.circle', selected: 'person.circle.fill' },
    icon: { set: 'Ionicons', name: 'person-circle-outline', selected: 'person-circle' },
  },
];

export function getTab(name: string) {
  return TABS.find((tab) => tab.name === name);
}
