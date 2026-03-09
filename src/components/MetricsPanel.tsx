import { useEffect, useMemo, useState } from "react";
import { type MetricsSnapshot, metricsStore } from "../perf/metricsStore";
import { useMetricsSnapshot } from "../perf/useMetricsSnapshot";
import { Button } from "./ui/button";

type ActionSummaryRow = {
  key: string;
  scenario: string;
  action: string;
  count: number;
  avg: number;
  p95: number;
  min: number;
  max: number;
  latest: number;
  over16Pct: number;
  over50Pct: number;
};

type SortKey = "avg" | "p95" | "latest" | "count";

type SavedMetricsSnapshot = {
  id: string;
  name: string;
  createdAt: number;
  snapshot: MetricsSnapshot;
};

const SAVED_SNAPSHOTS_KEY = "react-perf-lab:saved-metrics-snapshots";

function percentile(sortedValues: number[], p: number) {
  if (sortedValues.length === 0) {
    return 0;
  }
  const index = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.ceil((p / 100) * sortedValues.length) - 1)
  );
  return sortedValues[index];
}

function buildActionSummaryRows(measures: MetricsSnapshot["measures"]) {
  const groups = new Map<string, { scenario: string; action: string; values: number[] }>();

  for (const item of measures) {
    const key = `${item.scenario}:::${item.action}`;
    const existing = groups.get(key);
    if (existing) {
      existing.values.push(item.duration);
    } else {
      groups.set(key, {
        scenario: item.scenario,
        action: item.action,
        values: [item.duration],
      });
    }
  }

  return Array.from(groups.entries()).map(([key, group]) => {
    const sorted = [...group.values].sort((a, b) => a - b);
    const total = sorted.reduce((sum, value) => sum + value, 0);
    const over16Count = sorted.filter((value) => value > 16).length;
    const over50Count = sorted.filter((value) => value > 50).length;
    return {
      key,
      scenario: group.scenario,
      action: group.action,
      count: sorted.length,
      avg: total / sorted.length,
      p95: percentile(sorted, 95),
      min: sorted[0],
      max: sorted[sorted.length - 1],
      latest: group.values[group.values.length - 1],
      over16Pct: (over16Count / sorted.length) * 100,
      over50Pct: (over50Count / sorted.length) * 100,
    };
  });
}

function getInitialSavedSnapshots() {
  if (typeof window === "undefined") {
    return [] as SavedMetricsSnapshot[];
  }
  try {
    const raw = window.localStorage.getItem(SAVED_SNAPSHOTS_KEY);
    if (!raw) {
      return [] as SavedMetricsSnapshot[];
    }
    const parsed = JSON.parse(raw) as SavedMetricsSnapshot[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [] as SavedMetricsSnapshot[];
  }
}

function toMarkdown(rows: ActionSummaryRow[]) {
  const header = [
    "| Action | Count | Avg | P95 | Min | Max | Latest | >16ms | >50ms |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|",
  ];
  const lines = rows.map(
    (row) =>
      `| ${row.scenario} / ${row.action} | ${row.count} | ${row.avg.toFixed(
        2
      )}ms | ${row.p95.toFixed(2)}ms | ${row.min.toFixed(2)}ms | ${row.max.toFixed(
        2
      )}ms | ${row.latest.toFixed(2)}ms | ${row.over16Pct.toFixed(
        0
      )}% | ${row.over50Pct.toFixed(0)}% |`
  );
  return [...header, ...lines].join("\n");
}

function getValueClass(value: number) {
  if (value > 50) {
    return "metrics-chip metrics-chip-danger";
  }
  if (value > 16) {
    return "metrics-chip metrics-chip-warn";
  }
  return "metrics-chip metrics-chip-ok";
}

export function MetricsPanel() {
  const snapshot = useMetricsSnapshot();
  const [sections, setSections] = useState({
    actionSummary: true,
    snapshots: true,
    renderCounts: true,
    measures: true,
    actionDiff: true,
    profiler: true,
  });
  const [sortBy, setSortBy] = useState<SortKey>("avg");
  const [scenarioFilter, setScenarioFilter] = useState("all");
  const [copyStatus, setCopyStatus] = useState<"idle" | "ok" | "error">("idle");
  const [savedSnapshots, setSavedSnapshots] = useState<SavedMetricsSnapshot[]>(
    () => getInitialSavedSnapshots()
  );
  const [snapshotA, setSnapshotA] = useState("");
  const [snapshotB, setSnapshotB] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SAVED_SNAPSHOTS_KEY,
        JSON.stringify(savedSnapshots)
      );
    } catch {
      // ignore persistence errors
    }
  }, [savedSnapshots]);

  const rawSummaryRows = useMemo(
    () => buildActionSummaryRows(snapshot.measures),
    [snapshot.measures]
  );

  const scenarioOptions = useMemo(
    () =>
      Array.from(new Set(rawSummaryRows.map((row) => row.scenario))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [rawSummaryRows]
  );

  const actionSummaryRows = useMemo(() => {
    const filtered = rawSummaryRows.filter(
      (row) => scenarioFilter === "all" || row.scenario === scenarioFilter
    );

    return filtered.sort((a, b) => {
      if (sortBy === "count") {
        return b.count - a.count || b.avg - a.avg;
      }
      if (sortBy === "p95") {
        return b.p95 - a.p95 || b.avg - a.avg;
      }
      if (sortBy === "latest") {
        return b.latest - a.latest || b.avg - a.avg;
      }
      return b.avg - a.avg || b.p95 - a.p95;
    });
  }, [rawSummaryRows, scenarioFilter, sortBy]);

  const diffRows = useMemo(() => {
    const a = savedSnapshots.find((item) => item.id === snapshotA);
    const b = savedSnapshots.find((item) => item.id === snapshotB);
    if (!a || !b) {
      return [];
    }

    const summaryA = new Map(buildActionSummaryRows(a.snapshot.measures).map((row) => [row.key, row]));
    const summaryB = new Map(buildActionSummaryRows(b.snapshot.measures).map((row) => [row.key, row]));

    const allKeys = new Set<string>([...summaryA.keys(), ...summaryB.keys()]);
    return Array.from(allKeys)
      .map((key) => {
        const rowA = summaryA.get(key);
        const rowB = summaryB.get(key);
        const scenario = rowB?.scenario ?? rowA?.scenario ?? "Unknown";
        const action = rowB?.action ?? rowA?.action ?? "Unknown";
        const avgDelta = (rowB?.avg ?? 0) - (rowA?.avg ?? 0);
        const p95Delta = (rowB?.p95 ?? 0) - (rowA?.p95 ?? 0);
        return {
          key,
          scenario,
          action,
          avgDelta,
          p95Delta,
        };
      })
      .sort((x, y) => Math.abs(y.avgDelta) - Math.abs(x.avgDelta))
      .slice(0, 8);
  }, [savedSnapshots, snapshotA, snapshotB]);

  const toggleSection = (key: keyof typeof sections) => {
    setSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const saveCurrentSnapshot = () => {
    const now = Date.now();
    const next: SavedMetricsSnapshot = {
      id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
      name: `Snapshot ${savedSnapshots.length + 1}`,
      createdAt: now,
      snapshot: metricsStore.exportSnapshot(),
    };
    setSavedSnapshots((prev) => [next, ...prev].slice(0, 20));
  };

  const removeSnapshot = (id: string) => {
    setSavedSnapshots((prev) => prev.filter((item) => item.id !== id));
    if (snapshotA === id) {
      setSnapshotA("");
    }
    if (snapshotB === id) {
      setSnapshotB("");
    }
  };

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(toMarkdown(actionSummaryRows));
      setCopyStatus("ok");
      setTimeout(() => setCopyStatus("idle"), 1400);
    } catch {
      setCopyStatus("error");
      setTimeout(() => setCopyStatus("idle"), 1800);
    }
  };

  return (
    <div className="metrics-panel">
      <div className="metrics-actions">
        <Button variant="outline" size="sm" onClick={() => metricsStore.clear()}>
          Clear Metrics
        </Button>
        <Button variant="outline" size="sm" onClick={saveCurrentSnapshot}>
          Save Snapshot
        </Button>
      </div>

      <div className="metrics-toggles">
        <Button
          variant={sections.actionSummary ? "default" : "outline"}
          size="sm"
          onClick={() => toggleSection("actionSummary")}
        >
          Action Summary
        </Button>
        <Button
          variant={sections.snapshots ? "default" : "outline"}
          size="sm"
          onClick={() => toggleSection("snapshots")}
        >
          Snapshots
        </Button>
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

      {sections.actionSummary && (
        <>
          <h3 className="metrics-section-title">Action Summary</h3>
          <div className="metrics-inline-controls">
            <label className="metrics-control">
              <span>Sort</span>
              <select
                className="metrics-select"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as SortKey)}
              >
                <option value="avg">Avg</option>
                <option value="p95">P95</option>
                <option value="latest">Latest</option>
                <option value="count">Count</option>
              </select>
            </label>
            <label className="metrics-control">
              <span>Scenario</span>
              <select
                className="metrics-select"
                value={scenarioFilter}
                onChange={(event) => setScenarioFilter(event.target.value)}
              >
                <option value="all">All</option>
                {scenarioOptions.map((scenario) => (
                  <option key={scenario} value={scenario}>
                    {scenario}
                  </option>
                ))}
              </select>
            </label>
            <Button variant="outline" size="sm" onClick={copySummary}>
              {copyStatus === "ok"
                ? "Copied"
                : copyStatus === "error"
                  ? "Copy Failed"
                  : "Copy Markdown"}
            </Button>
          </div>
          {actionSummaryRows.length === 0 ? (
            <div className="metrics-subtext">No measured actions yet.</div>
          ) : (
            <div className="metrics-table-wrap">
              <table className="metrics-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Count</th>
                    <th>Avg</th>
                    <th>P95</th>
                    <th>Latest</th>
                    <th>Min</th>
                    <th>Max</th>
                    <th>&gt;16ms</th>
                    <th>&gt;50ms</th>
                  </tr>
                </thead>
                <tbody>
                  {actionSummaryRows.map((row) => (
                    <tr key={row.key}>
                      <td>
                        {row.scenario} / {row.action}
                      </td>
                      <td>{row.count}</td>
                      <td>
                        <span className={getValueClass(row.avg)}>
                          {row.avg.toFixed(2)}ms
                        </span>
                      </td>
                      <td>
                        <span className={getValueClass(row.p95)}>
                          {row.p95.toFixed(2)}ms
                        </span>
                      </td>
                      <td>
                        <span className={getValueClass(row.latest)}>
                          {row.latest.toFixed(2)}ms
                        </span>
                      </td>
                      <td>{row.min.toFixed(2)}ms</td>
                      <td>{row.max.toFixed(2)}ms</td>
                      <td>{row.over16Pct.toFixed(0)}%</td>
                      <td>{row.over50Pct.toFixed(0)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {sections.snapshots && (
        <>
          <h3 className="metrics-section-title">Session Snapshots</h3>
          {savedSnapshots.length === 0 ? (
            <div className="metrics-subtext">No saved snapshots yet.</div>
          ) : (
            <div className="metrics-inline-controls">
              <label className="metrics-control">
                <span>A</span>
                <select
                  className="metrics-select"
                  value={snapshotA}
                  onChange={(event) => setSnapshotA(event.target.value)}
                >
                  <option value="">Select snapshot</option>
                  {savedSnapshots.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="metrics-control">
                <span>B</span>
                <select
                  className="metrics-select"
                  value={snapshotB}
                  onChange={(event) => setSnapshotB(event.target.value)}
                >
                  <option value="">Select snapshot</option>
                  {savedSnapshots.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const selected = savedSnapshots.find((item) => item.id === snapshotA);
                  if (selected) {
                    metricsStore.loadSnapshot(selected.snapshot);
                  }
                }}
                disabled={!snapshotA}
              >
                Load A
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const selected = savedSnapshots.find((item) => item.id === snapshotB);
                  if (selected) {
                    metricsStore.loadSnapshot(selected.snapshot);
                  }
                }}
                disabled={!snapshotB}
              >
                Load B
              </Button>
            </div>
          )}

          {savedSnapshots.length > 0 && (
            <ul className="metrics-list">
              {savedSnapshots.map((item) => (
                <li key={item.id}>
                  <span>
                    {item.name} - {new Date(item.createdAt).toLocaleTimeString()}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeSnapshot(item.id)}
                    className="metrics-inline-btn"
                  >
                    Delete
                  </Button>
                </li>
              ))}
            </ul>
          )}

          {snapshotA && snapshotB && diffRows.length > 0 && (
            <div className="metrics-diff-block">
              <div className="metrics-subtext">Top Avg Delta (B - A)</div>
              <ul className="metrics-list">
                {diffRows.map((item) => (
                  <li key={item.key}>
                    {item.scenario} / {item.action}: avg {item.avgDelta >= 0 ? "+" : ""}
                    {item.avgDelta.toFixed(2)}ms, p95 {item.p95Delta >= 0 ? "+" : ""}
                    {item.p95Delta.toFixed(2)}ms
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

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
