import { memo, useCallback, useState } from "react";
import { useMeasuredAction } from "../../hooks/useMeasuredAction";
import { useRenderLogger } from "../../hooks/useRenderLogger";
import { useWhyDidYouUpdate } from "../../hooks/useWhyDidYouUpdate";
import { ProfiledSection } from "../../perf/ProfiledSection";

type ChildProps = {
  count: number;
  onIncrement: () => void;
  label: string;
};

function PlainChild({ count, onIncrement, label }: ChildProps) {
  useRenderLogger(`PlainChild:${label}`);
  useWhyDidYouUpdate(`PlainChild:${label}`, { count, onIncrement, label });

  return (
    <div style={cardStyle}>
      <strong>{label}</strong>
      <div>count: {count}</div>
      <button onClick={onIncrement}>Increment</button>
    </div>
  );
}

const MemoChild = memo(function MemoChild({
  count,
  onIncrement,
  label,
}: ChildProps) {
  useRenderLogger(`MemoChild:${label}`);
  useWhyDidYouUpdate(`MemoChild:${label}`, { count, onIncrement, label });

  return (
    <div style={cardStyle}>
      <strong>{label}</strong>
      <div>count: {count}</div>
      <button onClick={onIncrement}>Increment</button>
    </div>
  );
});

export function ParentChildMemoScenario() {
  const [count, setCount] = useState(0);
  const [themeTick, setThemeTick] = useState(0);
  const measure = useMeasuredAction("ParentChildMemoScenario");

  useRenderLogger("ParentChildMemoScenario");

  const stableIncrement = useCallback(() => {
    measure("stable-increment", () => {
      setCount((prev) => prev + 1);
    });
  }, [measure]);

  return (
    <ProfiledSection id="ParentChildMemoScenario">
      <div style={containerStyle}>
        <h3>Parent/Child Memo Scenario</h3>
        <p>
          Click <em>Update unrelated parent state</em> and compare which child
          rerenders.
        </p>

        <div style={toolbarStyle}>
          <button
            onClick={() =>
              measure("update-unrelated-parent-state", () => {
                setThemeTick((prev) => prev + 1);
              })
            }
          >
            Update unrelated parent state ({themeTick})
          </button>

          <button
            onClick={() =>
              measure("increment-parent-count", () => {
                setCount((prev) => prev + 1);
              })
            }
          >
            Increment parent count
          </button>
        </div>

        <div style={gridStyle}>
          <PlainChild
            label="Plain child + inline callback"
            count={count}
            onIncrement={() =>
              measure("plain-inline-increment", () => {
                setCount((prev) => prev + 1);
              })
            }
          />

          <MemoChild
            label="Memo child + inline callback"
            count={count}
            onIncrement={() =>
              measure("memo-inline-increment", () => {
                setCount((prev) => prev + 1);
              })
            }
          />

          <MemoChild
            label="Memo child + stable callback"
            count={count}
            onIncrement={stableIncrement}
          />
        </div>
      </div>
    </ProfiledSection>
  );
}

const containerStyle: React.CSSProperties = {
  display: "grid",
  gap: 16,
};

const toolbarStyle: React.CSSProperties = {
  display: "flex",
  gap: 12,
  flexWrap: "wrap",
};

const gridStyle: React.CSSProperties = {
  display: "grid",
  gap: 12,
};

const cardStyle: React.CSSProperties = {
  border: "1px solid #ccc",
  borderRadius: 8,
  padding: 12,
};