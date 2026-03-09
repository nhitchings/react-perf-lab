import { useCallback } from "react";
import { metricsStore } from "../perf/metricsStore";

export function useMeasuredAction(scenario: string) {
  return useCallback(
    <T,>(action: string, fn: () => T): T => {
      const startTime = performance.now();
      const id = `${scenario}:${action}:${startTime}`;
      const actionTimestamp = Date.now();

      metricsStore.startAction(id, scenario, action, actionTimestamp);

      try {
        return fn();
      } finally {
        // Measure from action start until after the next paint cycle.
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const duration = performance.now() - startTime;
            metricsStore.recordMeasure({
              scenario,
              action,
              duration,
              timestamp: actionTimestamp,
            });
            metricsStore.finishAction(id, duration);

            console.log(
              `[measure] ${scenario}:${action} -> ${duration.toFixed(2)}ms`
            );
          });
        });
      }
    },
    [scenario]
  );
}
