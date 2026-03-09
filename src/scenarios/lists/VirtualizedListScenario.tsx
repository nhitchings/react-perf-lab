import { Profiler, useMemo, useState, type ReactNode, type UIEvent } from "react";
import { useMeasuredAction } from "../../hooks/useMeasuredAction";
import { useRenderLogger } from "../../hooks/useRenderLogger";
import { ProfiledSection } from "../../perf/ProfiledSection";
import { metricsStore } from "../../perf/metricsStore";

type RowItem = {
  id: number;
  name: string;
  score: number;
};

const ROW_HEIGHT = 34;
const VIEWPORT_HEIGHT = 320;
const OVERSCAN = 6;

function buildItems(size: number) {
  return Array.from({ length: size }, (_, index) => ({
    id: index + 1,
    name: `User ${index + 1}`,
    score: (index * 37) % 1000,
  }));
}

function FullListPanel({ items }: { items: RowItem[] }) {
  useRenderLogger("VirtualizedList:FullListPanel");

  return (
    <div className="scenario-panel">
      <h4>Full list render</h4>
      <p className="scenario-description">
        Renders every row into the DOM each render pass.
      </p>
      <div style={viewportStyle}>
        {items.map((item) => (
          <div key={`full-${item.id}`} style={rowStyle}>
            {item.name} - score {item.score}
          </div>
        ))}
      </div>
    </div>
  );
}

function WindowedListPanel({ items }: { items: RowItem[] }) {
  const [scrollTop, setScrollTop] = useState(0);
  useRenderLogger("VirtualizedList:WindowedListPanel");

  const totalHeight = items.length * ROW_HEIGHT;
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2;
  const endIndex = Math.min(items.length, startIndex + visibleCount);
  const visibleRows = items.slice(startIndex, endIndex);
  const offsetTop = startIndex * ROW_HEIGHT;

  return (
    <div className="scenario-panel">
      <h4>Windowed render</h4>
      <p className="scenario-description">
        Renders only the visible slice plus overscan rows.
      </p>
      <div
        style={viewportStyle}
        onScroll={(event: UIEvent<HTMLDivElement>) => {
          setScrollTop(event.currentTarget.scrollTop);
        }}
      >
        <div style={{ height: totalHeight, position: "relative" }}>
          <div
            style={{
              position: "absolute",
              top: offsetTop,
              left: 0,
              right: 0,
              display: "grid",
            }}
          >
            {visibleRows.map((item) => (
              <div key={`windowed-${item.id}`} style={rowStyle}>
                {item.name} - score {item.score}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="metrics-subtext">
        Visible rows: {visibleRows.length} / {items.length}
      </div>
    </div>
  );
}

function PanelActionProfiler({
  id,
  action,
  children,
}: {
  id: string;
  action: string;
  children: ReactNode;
}) {
  return (
    <Profiler
      id={id}
      onRender={(profilerId, phase, actualDuration) => {
        if (phase !== "update" || action === "idle") {
          return;
        }
        metricsStore.recordMeasure({
          scenario: profilerId,
          action,
          duration: actualDuration,
          timestamp: Date.now(),
        });
      }}
    >
      {children}
    </Profiler>
  );
}

export function VirtualizedListScenario() {
  const measure = useMeasuredAction("VirtualizedListScenario");
  const [query, setQuery] = useState("");
  const [unrelatedTick, setUnrelatedTick] = useState(0);
  const [size, setSize] = useState(4000);
  const [lastAction, setLastAction] = useState("idle");

  useRenderLogger("VirtualizedListScenario");

  const items = useMemo(() => buildItems(size), [size]);
  const lowerQuery = query.toLowerCase();
  const filtered = useMemo(
    () =>
      items.filter(
        (item) =>
          item.name.toLowerCase().includes(lowerQuery) ||
          String(item.score).includes(lowerQuery)
      ),
    [items, lowerQuery]
  );

  return (
    <ProfiledSection id="VirtualizedListScenario">
      <div className="scenario-layout">
        <h3>Large List Virtualization Scenario</h3>
        <p>
          Compare rendering all rows versus rendering only the visible window.
          Use unrelated updates and filtering to compare render pressure.
        </p>

        <div className="scenario-toolbar">
          <input
            value={query}
            onChange={(event) =>
              measure("change-filter-query", () => {
                setLastAction("change-filter-query");
                setQuery(event.target.value);
              })
            }
            placeholder="Filter rows..."
          />

          <button
            onClick={() =>
              measure("increase-list-size", () => {
                setLastAction("increase-list-size");
                setSize((prev) => prev + 1000);
              })
            }
          >
            +1000 rows ({size})
          </button>

          <button
            onClick={() =>
              measure("decrease-list-size", () => {
                setLastAction("decrease-list-size");
                setSize((prev) => Math.max(1000, prev - 1000));
              })
            }
          >
            -1000 rows
          </button>

          <button
            onClick={() =>
              measure("unrelated-parent-update", () => {
                setLastAction("unrelated-parent-update");
                setUnrelatedTick((prev) => prev + 1);
              })
            }
          >
            Unrelated parent update ({unrelatedTick})
          </button>
        </div>

        <div className="scenario-two-column">
          <PanelActionProfiler
            id="VirtualizedListScenario:FullListPanel"
            action={lastAction}
          >
            <ProfiledSection id="VirtualizedListScenario:FullListPanel">
              <FullListPanel items={filtered} />
            </ProfiledSection>
          </PanelActionProfiler>
          <PanelActionProfiler
            id="VirtualizedListScenario:WindowedListPanel"
            action={lastAction}
          >
            <ProfiledSection id="VirtualizedListScenario:WindowedListPanel">
              <WindowedListPanel items={filtered} />
            </ProfiledSection>
          </PanelActionProfiler>
        </div>
      </div>
    </ProfiledSection>
  );
}

const viewportStyle: React.CSSProperties = {
  border: "1px solid #dbe2f1",
  borderRadius: 8,
  overflow: "auto",
  height: VIEWPORT_HEIGHT,
  background: "#fff",
};

const rowStyle: React.CSSProperties = {
  height: ROW_HEIGHT,
  borderBottom: "1px solid #eef2ff",
  display: "flex",
  alignItems: "center",
  padding: "0 10px",
  fontSize: 14,
};
