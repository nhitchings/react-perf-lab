import { useMemo, useState } from "react";
import { useMeasuredAction } from "../../hooks/useMeasuredAction";
import { useRenderLogger } from "../../hooks/useRenderLogger";
import { ProfiledSection } from "../../perf/ProfiledSection";

type Item = {
  id: number;
  name: string;
  active: boolean;
  score: number;
};

function expensiveFilterAndSort(items: Item[], query: string) {
  const lower = query.toLowerCase();

  const filtered = items.filter(
    (item) =>
      item.name.toLowerCase().includes(lower) ||
      String(item.score).includes(lower)
  );

  // fake extra work
  let waste = 0;
  for (let i = 0; i < 250000; i += 1) {
    waste += i % 7;
  }

  return filtered.sort((a, b) => b.score - a.score + waste * 0);
}

function ListBlock({
  title,
  items,
}: {
  title: string;
  items: Item[];
}) {
  useRenderLogger(`ListBlock:${title}`);

  return (
    <div style={panelStyle}>
      <strong>{title}</strong>
      <div>Visible rows: {items.length}</div>
      <div style={{ maxHeight: 220, overflow: "auto", marginTop: 8 }}>
        {items.slice(0, 20).map((item) => (
          <div key={`${title}-${item.id}`}>
            {item.name} — score {item.score} — {item.active ? "active" : "archived"}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DerivedListScenario() {
  const measure = useMeasuredAction("DerivedListScenario");
  const [query, setQuery] = useState("");
  const [unrelated, setUnrelated] = useState(0);

  useRenderLogger("DerivedListScenario");

  const items = useMemo<Item[]>(
    () =>
      Array.from({ length: 3000 }, (_, index) => ({
        id: index + 1,
        name: `User ${index + 1}`,
        active: index % 2 === 0,
        score: (index * 17) % 1000,
      })),
    []
  );

  const noMemoItems = expensiveFilterAndSort(items, query);

  const memoItems = useMemo(() => {
    return expensiveFilterAndSort(items, query);
  }, [items, query]);

  return (
    <ProfiledSection id="DerivedListScenario">
      <div style={scenarioStyle}>
        <h3>Derived List Scenario</h3>
        <p>
          Type in the filter, then update unrelated state. The non-memoized list
          recalculates every render. The memoized list only recalculates when
          its dependencies change.
        </p>

        <div style={toolbarStyle}>
          <input
            value={query}
            onChange={(event) =>
              measure("change-filter-query", () => {
                setQuery(event.target.value);
              })
            }
            placeholder="Search users..."
          />

          <button
            onClick={() =>
              measure("update-unrelated-derived-state", () => {
                setUnrelated((prev) => prev + 1);
              })
            }
          >
            Update unrelated state ({unrelated})
          </button>
        </div>

        <div style={twoColumnStyle}>
          <ListBlock title="No useMemo" items={noMemoItems} />
          <ListBlock title="With useMemo" items={memoItems} />
        </div>
      </div>
    </ProfiledSection>
  );
}

const scenarioStyle: React.CSSProperties = {
  display: "grid",
  gap: 16,
};

const toolbarStyle: React.CSSProperties = {
  display: "flex",
  gap: 12,
  flexWrap: "wrap",
};

const twoColumnStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: 24,
};

const panelStyle: React.CSSProperties = {
  border: "1px solid #ccc",
  borderRadius: 8,
  padding: 12,
};