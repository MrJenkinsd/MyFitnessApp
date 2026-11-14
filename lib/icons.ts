import type Ionicons from '@expo/vector-icons/Ionicons';
import type React from 'react';

import type { Workout } from '@/lib/workouts';

export type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

export function categoryIcon(w: Pick<Workout, 'category'>): IoniconName {
  switch (w.category) {
    case 'Cardio':
      return 'bicycle';
    case 'HIIT':
      return 'flash';
    case 'Mobility':
      return 'body';
    default:
      return 'barbell';
  }
}
