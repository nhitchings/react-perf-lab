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
};

class MetricsStore {
  private renderCounts = new Map<string, number>();
  private measures: MeasureMetric[] = [];
  private profilerEntries: ProfilerMetric[] = [];
  private listeners = new Set<() => void>();

  private snapshot: MetricsSnapshot = {
    renderCounts: [],
    measures: [],
    profilerEntries: [],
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

  recordRender(name: string, count: number) {
    this.renderCounts.set(name, count);
    this.emit();
  }

  recordMeasure(metric: MeasureMetric) {
    this.measures.push(metric);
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
    this.emit();
  }
}

export const metricsStore = new MetricsStore();