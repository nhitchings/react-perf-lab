# React Perf Lab

Interactive React performance playground for comparing rerender behavior across common patterns.

## What This Project Is

`react-perf-lab` is a small lab app built with React + TypeScript + Vite.  
Each route demonstrates a specific rendering pattern, and a live metrics panel helps you inspect what rerendered and how long actions took.

## Scenarios

- `Parent / Child Memo` (`/`)
- `Row Callbacks` (`/callbacks`)
- `Derived List` (`/derived`)
- `Context Blast Radius` (`/context`)
- `Zustand vs Context` (`/zustand-vs-context`)

Routes are defined in [src/app/routes.tsx](src/app/routes.tsx).

## Metrics and Instrumentation

The app includes a docked metrics panel (show/hide toggle) that displays:

- Render counts
- Measured action durations
- React Profiler entries

Core files:

- [src/perf/metricsStore.ts](src/perf/metricsStore.ts)
- [src/perf/ProfiledSection.tsx](src/perf/ProfiledSection.tsx)
- [src/hooks/useRenderLogger.ts](src/hooks/useRenderLogger.ts)
- [src/hooks/useMeasuredAction.ts](src/hooks/useMeasuredAction.ts)
- [src/components/MetricsPanel.tsx](src/components/MetricsPanel.tsx)

## Tech Stack

- React 19
- TypeScript
- Vite 7
- React Router 7
- Zustand (store comparison scenario)

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Run dev server:

```bash
npm run dev
```

3. Build for production:

```bash
npm run build
```

4. Preview production build:

```bash
npm run preview
```

5. Lint:

```bash
npm run lint
```

## Project Structure

- `src/app`: app shell and route registry
- `src/scenarios`: performance demo scenarios
- `src/perf`: profiling/metrics collection primitives
- `src/hooks`: reusable measurement/logging hooks
- `src/components`: UI and shared components

## Notes

- The goal is educational clarity, not production UI polish.
- Most scenarios intentionally include "bad" and "good" patterns so rerender differences are easy to observe.
