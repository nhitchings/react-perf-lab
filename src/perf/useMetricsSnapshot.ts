import { useSyncExternalStore } from "react";
import { metricsStore } from "./metricsStore";

export function useMetricsSnapshot() {
  return useSyncExternalStore(
    metricsStore.subscribe.bind(metricsStore),
    metricsStore.getSnapshot.bind(metricsStore)
  );
}