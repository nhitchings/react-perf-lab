import { metricsStore } from "../perf/metricsStore";
import { useMetricsSnapshot } from "../perf/useMetricsSnapshot";
import { Button } from "./ui/button";

export function MetricsPanel() {
  const snapshot = useMetricsSnapshot();

  return (
    <div className="metrics-panel">
      <div className="metrics-actions">
        <Button variant="outline" size="sm" onClick={() => metricsStore.clear()}>
          Clear Metrics
        </Button>
      </div>

      <h3 className="metrics-section-title">Render Counts</h3>
      <ul className="metrics-list">
        {snapshot.renderCounts.map((item) => (
          <li key={item.name}>
            {item.name}: {item.count}
          </li>
        ))}
      </ul>

      <h3 className="metrics-section-title">Measures</h3>
      <ul className="metrics-list">
        {snapshot.measures.slice(-10).map((item, index) => (
          <li key={`${item.scenario}-${item.action}-${item.timestamp}-${index}`}>
            {item.scenario} / {item.action}: {item.duration.toFixed(2)}ms
          </li>
        ))}
      </ul>

      <h3 className="metrics-section-title">Profiler</h3>
      <ul className="metrics-list">
        {snapshot.profilerEntries.slice(-10).map((item, index) => (
          <li key={`${item.id}-${item.timestamp}-${index}`}>
            {item.id} [{item.phase}] actual: {item.actualDuration.toFixed(2)}ms,
            base: {item.baseDuration.toFixed(2)}ms
          </li>
        ))}
      </ul>
    </div>
  );
}
