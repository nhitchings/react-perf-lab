import { memo, useCallback, useState } from "react";
import { useMeasuredAction } from "../../hooks/useMeasuredAction";
import { useRenderLogger } from "../../hooks/useRenderLogger";
import { useWhyDidYouUpdate } from "../../hooks/useWhyDidYouUpdate";
import { ProfiledSection } from "../../perf/ProfiledSection";

const Child = memo(function Child({
  count,
  onIncrement,
}: {
  count: number;
  onIncrement: () => void;
}) {
  useRenderLogger("Child");
  useWhyDidYouUpdate("Child", { count, onIncrement });

  return (
    <div>
      <div>Child count: {count}</div>
      <button onClick={onIncrement}>Increment from Child</button>
    </div>
  );
});

export function MemoScenario() {
  const [count, setCount] = useState(0);
  const [other, setOther] = useState(0);
  const measure = useMeasuredAction("MemoScenario");

  useRenderLogger("MemoScenario");

  const handleIncrement = useCallback(() => {
    measure("increment-count", () => {
      setCount((prev) => prev + 1);
    });
  }, [measure]);

  return (
    <ProfiledSection id="MemoScenario">
      <div style={{ display: "grid", gap: 12 }}>
        <button
          onClick={() =>
            measure("increment-other", () => {
              setOther((prev) => prev + 1);
            })
          }
        >
          Update unrelated state ({other})
        </button>

        <Child count={count} onIncrement={handleIncrement} />
      </div>
    </ProfiledSection>
  );
}