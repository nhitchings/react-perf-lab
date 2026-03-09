import { useCallback } from "react";
import { metricsStore } from "../perf/metricsStore";

export function useMeasuredAction(scenario: string) {
  return useCallback(
    <T,>(action: string, fn: () => T): T => {
      const id = `${scenario}:${action}:${performance.now()}`;
      const startMark = `${id}:start`;
      const endMark = `${id}:end`;
      const actionTimestamp = Date.now();

      metricsStore.startAction(id, scenario, action, actionTimestamp);

      performance.mark(startMark);

      try {
        return fn();
      } finally {
        performance.mark(endMark);
        performance.measure(`${scenario}:${action}`, startMark, endMark);

        const entries = performance.getEntriesByName(`${scenario}:${action}`);
        const latest = entries[entries.length - 1];
        const duration = latest?.duration ?? 0;

        metricsStore.recordMeasure({
          scenario,
          action,
          duration,
          timestamp: actionTimestamp,
        });

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            metricsStore.finishAction(id, duration);
          });
        });

        console.log(
          `[measure] ${scenario}:${action} -> ${duration.toFixed(2)}ms`
        );

        performance.clearMarks(startMark);
        performance.clearMarks(endMark);
        performance.clearMeasures(`${scenario}:${action}`);
      }
    },
    [scenario]
  );
}
