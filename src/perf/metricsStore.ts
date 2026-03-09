// src/perf/metricsStore.ts
// This file defines a simple in-memory store for performance metrics, including render counts, custom measures, and profiler entries. It also provides a subscription mechanism for components to listen for updates to the metrics.

export type MeasureMetric = {
  scenario: string;
  action: string;
  duration: number;
  timestamp: number;
};

export type ProfilerMetric = {
  id: string;
  phase: "mount" | "update" | "nested-update";
  actualDuration: number;
  baseDuration: number;
  startTime: number;
  commitTime: number;
  timestamp: number;
};

export type MetricsSnapshot = {
  renderCounts: Array<{
    name: string;
    count: number;
  }>;
  measures: MeasureMetric[];
  profilerEntries: ProfilerMetric[];
  actionRenderDiffs: ActionRenderDiffMetric[];
};

export type ActionRenderDiffMetric = {
  scenario: string;
  action: string;
  duration: number;
  timestamp: number;
  rerenderedComponents: Array<{
    name: string;
    delta: number;
    finalCount: number;
  }>;
};

type PendingAction = {
  scenario: string;
  action: string;
  timestamp: number;
  baselineRenderCounts: Map<string, number>;
};

class MetricsStore {
  private renderCounts = new Map<string, number>();
  private measures: MeasureMetric[] = [];
  private profilerEntries: ProfilerMetric[] = [];
  private actionRenderDiffs: ActionRenderDiffMetric[] = [];
  private pendingActions = new Map<string, PendingAction>();
  private listeners = new Set<() => void>();

  private snapshot: MetricsSnapshot = {
    renderCounts: [],
    measures: [],
    profilerEntries: [],
    actionRenderDiffs: [],
  };

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private updateSnapshot() {
    this.snapshot = {
      renderCounts: Array.from(this.renderCounts.entries()).map(
        ([name, count]) => ({
          name,
          count,
        })
      ),
      measures: [...this.measures],
      profilerEntries: [...this.profilerEntries],
      actionRenderDiffs: [...this.actionRenderDiffs],
    };
  }

  private emit() {
    this.updateSnapshot();
    for (const listener of this.listeners) {
      listener();
    }
  }

  getSnapshot = () => {
    return this.snapshot;
  };

  exportSnapshot = (): MetricsSnapshot => {
    return {
      renderCounts: this.snapshot.renderCounts.map((item) => ({ ...item })),
      measures: this.snapshot.measures.map((item) => ({ ...item })),
      profilerEntries: this.snapshot.profilerEntries.map((item) => ({ ...item })),
      actionRenderDiffs: this.snapshot.actionRenderDiffs.map((item) => ({
        ...item,
        rerenderedComponents: item.rerenderedComponents.map((component) => ({
          ...component,
        })),
      })),
    };
  };

  loadSnapshot = (snapshot: MetricsSnapshot) => {
    this.renderCounts = new Map(
      snapshot.renderCounts.map((item) => [item.name, item.count])
    );
    this.measures = snapshot.measures.map((item) => ({ ...item }));
    this.profilerEntries = snapshot.profilerEntries.map((item) => ({ ...item }));
    this.actionRenderDiffs = snapshot.actionRenderDiffs.map((item) => ({
      ...item,
      rerenderedComponents: item.rerenderedComponents.map((component) => ({
        ...component,
      })),
    }));
    this.pendingActions.clear();
    this.emit();
  };

  recordRender(name: string, count: number) {
    this.renderCounts.set(name, count);
    this.emit();
  }

  recordMeasure(metric: MeasureMetric) {
    this.measures.push(metric);
    this.emit();
  }

  startAction(actionId: string, scenario: string, action: string, timestamp: number) {
    this.pendingActions.set(actionId, {
      scenario,
      action,
      timestamp,
      baselineRenderCounts: new Map(this.renderCounts),
    });
  }

  finishAction(actionId: string, duration: number) {
    const pending = this.pendingActions.get(actionId);
    if (!pending) {
      return;
    }

    this.pendingActions.delete(actionId);

    const rerenderedComponents = Array.from(this.renderCounts.entries())
      .map(([name, finalCount]) => {
        const baselineCount = pending.baselineRenderCounts.get(name) ?? 0;
        const delta = finalCount - baselineCount;
        return { name, delta, finalCount };
      })
      .filter((item) => item.delta > 0)
      .sort((a, b) => b.delta - a.delta || a.name.localeCompare(b.name));

    this.actionRenderDiffs.push({
      scenario: pending.scenario,
      action: pending.action,
      duration,
      timestamp: pending.timestamp,
      rerenderedComponents,
    });

    this.emit();
  }

  recordProfiler(metric: ProfilerMetric) {
    this.profilerEntries.push(metric);
    this.emit();
  }

  clear() {
    this.renderCounts.clear();
    this.measures = [];
    this.profilerEntries = [];
    this.actionRenderDiffs = [];
    this.pendingActions.clear();
    this.emit();
  }
}

export const metricsStore = new MetricsStore();
