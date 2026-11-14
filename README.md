# Pulse — MyFitnessApp

A fitness tracker for iOS, Android and web, built with [Expo](https://expo.dev) (SDK 58), Expo Router, and
[ExpoKit](https://github.com/ExpoKit/ExpoKit) animated components and charts.

## Features

- **Today** — Move / Active / Steps activity rings, 7-day step trend, hydration tracker, weekly step chart, and an
  "Up next" workout suggestion (the one you've done least recently).
- **Workouts** — a library of 8 strength, cardio, HIIT and mobility workouts with category filters, plus your history
  (long-press to delete).
- **Live session** — running clock with pause, tap-to-complete sets, automatic 60 s rest timer, calorie estimate,
  and a confetti summary screen when you finish.
- **Progress** — streak, 30-day workout count vs the previous 30 days, weekly goal bars, a 12-week training heatmap,
  body-weight chart with goal line (log a weigh-in from here), weekly lifting volume, and personal bests.
- **You** — daily goals (steps, calories, active minutes, water, workouts/week, goal weight), kg/lb units,
  System/Light/Dark appearance, haptics toggle, and demo/clear data.

Everything is stored on the device with AsyncStorage. On first launch the app loads 12 weeks of sample history so the
charts aren't empty — clear it from **You → Clear all activity**.

## Run it

```bash
npm install
npx expo start
```

Scan the QR code with **Expo Go** on your phone (everything used here runs in Expo Go), or press `w` for web.
On iOS 26+ dev builds (`npx expo run:ios`) the tab bar uses real Liquid Glass; elsewhere it uses a floating glass
look-alike.

## Project layout

| Path | What |
| --- | --- |
| `app/(tabs)/` | Today (`index`), Workouts, Progress, You (`profile`) |
| `app/workout/[id].tsx` | Live workout session + finish summary |
| `lib/store.tsx` | App state, persistence, demo data, selectors |
| `lib/workouts.ts` | Workout library and helpers (calorie estimate, formatting) |
| `lib/tabs.ts` | Tab bar labels, icons and colours |
| `lib/theme.ts` | Brand accent and metric colours |
| `components/ui/` | ExpoKit components (copied in by the CLI — yours to edit) |

## Adding more ExpoKit components

```bash
npx @expokit/cli@latest add --list
npx @expokit/cli@latest add date-picker bottom-sheet
```

## Checks

```bash
npx tsc --noEmit
```
