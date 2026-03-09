import { metricsStore } from "../perf/metricsStore";
import { useMetricsSnapshot } from "../perf/useMetricsSnapshot";
import { Button } from "./ui/button";
import { useState } from "react";

export function MetricsPanel() {
  const snapshot = useMetricsSnapshot();
  const [sections, setSections] = useState({
    renderCounts: true,
    measures: true,
    actionDiff: true,
    profiler: true,
  });

  const toggleSection = (key: keyof typeof sections) => {
    setSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <div className="metrics-panel">
      <div className="metrics-actions">
        <Button variant="outline" size="sm" onClick={() => metricsStore.clear()}>
          Clear Metrics
        </Button>
      </div>

      <div className="metrics-toggles">
        <Button
          variant={sections.renderCounts ? "default" : "outline"}
          size="sm"
          onClick={() => toggleSection("renderCounts")}
        >
          Render Counts
        </Button>
        <Button
          variant={sections.measures ? "default" : "outline"}
          size="sm"
          onClick={() => toggleSection("measures")}
        >
          Measures
        </Button>
        <Button
          variant={sections.actionDiff ? "default" : "outline"}
          size="sm"
          onClick={() => toggleSection("actionDiff")}
        >
          Action Diff
        </Button>
        <Button
          variant={sections.profiler ? "default" : "outline"}
          size="sm"
          onClick={() => toggleSection("profiler")}
        >
          Profiler
        </Button>
      </div>

      {sections.renderCounts && (
        <>
          <h3 className="metrics-section-title">Render Counts</h3>
          <ul className="metrics-list">
            {snapshot.renderCounts.map((item) => (
              <li key={item.name}>
                {item.name}: {item.count}
              </li>
            ))}
          </ul>
        </>
      )}

      {sections.measures && (
        <>
          <h3 className="metrics-section-title">Measures</h3>
          <ul className="metrics-list">
            {snapshot.measures.slice(-10).map((item, index) => (
              <li key={`${item.scenario}-${item.action}-${item.timestamp}-${index}`}>
                {item.scenario} / {item.action}: {item.duration.toFixed(2)}ms
              </li>
            ))}
          </ul>
        </>
      )}

      {sections.actionDiff && (
        <>
          <h3 className="metrics-section-title">Action Rerender Diff</h3>
          <ul className="metrics-list">
            {snapshot.actionRenderDiffs.slice(-10).map((item, index) => (
              <li key={`${item.scenario}-${item.action}-${item.timestamp}-${index}`}>
                <div>
                  {item.scenario} / {item.action}: {item.duration.toFixed(2)}ms
                </div>
                {item.rerenderedComponents.length === 0 ? (
                  <div className="metrics-subtext">
                    No component rerenders detected.
                  </div>
                ) : (
                  <div className="metrics-subtext">
                    {item.rerenderedComponents
                      .slice(0, 6)
                      .map((component) => `${component.name} (+${component.delta})`)
                      .join(", ")}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {sections.profiler && (
        <>
          <h3 className="metrics-section-title">Profiler</h3>
          <ul className="metrics-list">
            {snapshot.profilerEntries.slice(-10).map((item, index) => (
              <li key={`${item.id}-${item.timestamp}-${index}`}>
                {item.id} [{item.phase}] actual: {item.actualDuration.toFixed(2)}ms,
                base: {item.baseDuration.toFixed(2)}ms
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
