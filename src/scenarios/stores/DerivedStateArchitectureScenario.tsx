import { useMemo, useState } from "react";
import { useMeasuredAction } from "../../hooks/useMeasuredAction";
import { useRenderLogger } from "../../hooks/useRenderLogger";
import { ProfiledSection } from "../../perf/ProfiledSection";

type UserItem = {
  id: number;
  name: string;
  score: number;
  team: "alpha" | "beta";
};

function buildUsers() {
  return Array.from({ length: 3000 }, (_, index) => ({
    id: index + 1,
    name: `User ${index + 1}`,
    score: (index * 17) % 1000,
    team: index % 2 === 0 ? "alpha" : "beta",
  })) satisfies UserItem[];
}

function expensiveDerive(items: UserItem[], query: string, minScore: number) {
  const lower = query.toLowerCase();
  const filtered = items.filter(
    (item) =>
      item.score >= minScore &&
      (item.name.toLowerCase().includes(lower) ||
        item.team.includes(lower) ||
        String(item.score).includes(lower))
  );

  let waste = 0;
  for (let i = 0; i < 180000; i += 1) {
    waste += i % 5;
  }

  const sorted = [...filtered].sort((a, b) => b.score - a.score + waste * 0);
  return {
    items: sorted,
    topScore: sorted[0]?.score ?? 0,
  };
}

function StoredDerivedPanel({
  result,
}: {
  result: ReturnType<typeof expensiveDerive>;
}) {
  useRenderLogger("DerivedStateArchitecture:StoredDerivedPanel");

  return (
    <div className="scenario-panel">
      <h4>Stored Derived State</h4>
      <p className="scenario-description">
        Derived values are duplicated in state and manually updated in event
        handlers. This can drift if one update path misses recomputation.
      </p>
      <div>Visible rows: {result.items.length}</div>
      <div>Top score: {result.topScore}</div>
      <div style={listStyle}>
        {result.items.slice(0, 16).map((item) => (
          <div key={`stored-${item.id}`}>
            {item.name} - {item.team} - {item.score}
          </div>
        ))}
      </div>
    </div>
  );
}

function ComputedDerivedPanel({
  users,
  query,
  minScore,
}: {
  users: UserItem[];
  query: string;
  minScore: number;
}) {
  useRenderLogger("DerivedStateArchitecture:ComputedDerivedPanel");

  const result = useMemo(
    () => expensiveDerive(users, query, minScore),
    [users, query, minScore]
  );

  return (
    <div className="scenario-panel">
      <h4>Computed on Read (useMemo)</h4>
      <p className="scenario-description">
        Derived values are computed directly from source state. Fewer moving
        parts and no extra synchronization state.
      </p>
      <div>Visible rows: {result.items.length}</div>
      <div>Top score: {result.topScore}</div>
      <div style={listStyle}>
        {result.items.slice(0, 16).map((item) => (
          <div key={`computed-${item.id}`}>
            {item.name} - {item.team} - {item.score}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DerivedStateArchitectureScenario() {
  const measure = useMeasuredAction("DerivedStateArchitectureScenario");
  const [query, setQuery] = useState("");
  const [minScore, setMinScore] = useState(100);
  const [unrelatedTick, setUnrelatedTick] = useState(0);
  const users = useMemo(() => buildUsers(), []);
  const [storedResult, setStoredResult] = useState(() =>
    expensiveDerive(users, "", 100)
  );

  useRenderLogger("DerivedStateArchitectureScenario");

  return (
    <ProfiledSection id="DerivedStateArchitectureScenario">
      <div className="scenario-layout">
        <h3>Derived State Architecture Scenario</h3>
        <p>
          Compare storing derived values in state via effects versus deriving them
          directly from source state.
        </p>

        <div className="scenario-toolbar">
          <input
            value={query}
            onChange={(event) =>
              measure("change-query", () => {
                const nextQuery = event.target.value;
                setQuery(nextQuery);
                setStoredResult(expensiveDerive(users, nextQuery, minScore));
              })
            }
            placeholder="Search users/team/score..."
          />

          <label style={labelStyle}>
            Min score
            <input
              type="range"
              min={0}
              max={1000}
              step={50}
              value={minScore}
              onChange={(event) =>
                measure("change-min-score", () => {
                  const nextMinScore = Number(event.target.value);
                  setMinScore(nextMinScore);
                  setStoredResult(expensiveDerive(users, query, nextMinScore));
                })
              }
            />
            <span>{minScore}</span>
          </label>

          <button
            onClick={() =>
              measure("unrelated-parent-update", () => {
                setUnrelatedTick((prev) => prev + 1);
              })
            }
          >
            Unrelated parent update ({unrelatedTick})
          </button>
        </div>

        <div className="scenario-two-column">
          <StoredDerivedPanel result={storedResult} />
          <ComputedDerivedPanel users={users} query={query} minScore={minScore} />
        </div>
      </div>
    </ProfiledSection>
  );
}

const labelStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
};

const listStyle: React.CSSProperties = {
  border: "1px solid #dbe2f1",
  borderRadius: 8,
  padding: 8,
  maxHeight: 240,
  overflow: "auto",
  fontSize: 14,
};
