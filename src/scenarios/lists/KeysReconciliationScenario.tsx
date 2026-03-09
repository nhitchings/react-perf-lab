import { memo, useMemo, useState } from "react";
import { useMeasuredAction } from "../../hooks/useMeasuredAction";
import { useRenderLogger } from "../../hooks/useRenderLogger";
import { ProfiledSection } from "../../perf/ProfiledSection";

type DemoItem = {
  id: number;
  label: string;
};

function makeInitialItems() {
  return Array.from({ length: 8 }, (_, index) => ({
    id: index + 1,
    label: `Item ${index + 1}`,
  }));
}

function shuffleArray<T>(input: T[]) {
  const next = [...input];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
  }
  return next;
}

const EditableRow = memo(function EditableRow({
  item,
  variant,
}: {
  item: DemoItem;
  variant: "stable" | "index";
}) {
  const [draft, setDraft] = useState("");
  useRenderLogger(`KeysReconciliation:${variant}:row:${item.id}`);

  return (
    <div style={rowStyle}>
      <div>
        <strong>{item.label}</strong> (id: {item.id})
      </div>
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Type here, then shuffle/prepend"
      />
    </div>
  );
});

function ListPanel({
  title,
  items,
  variant,
}: {
  title: string;
  items: DemoItem[];
  variant: "stable" | "index";
}) {
  useRenderLogger(`KeysReconciliation:${variant}:panel`);

  return (
    <div className="scenario-panel">
      <h4>{title}</h4>
      <p className="scenario-description">
        {variant === "stable"
          ? "Uses item.id as key. Local input state should stay with the correct row after reordering."
          : "Uses index as key. Reordering can move local input state to the wrong row."}
      </p>
      <div style={rowsWrapStyle}>
        {items.map((item, index) => (
          <EditableRow
            key={variant === "stable" ? item.id : index}
            item={item}
            variant={variant}
          />
        ))}
      </div>
    </div>
  );
}

export function KeysReconciliationScenario() {
  const measure = useMeasuredAction("KeysReconciliationScenario");
  const [items, setItems] = useState<DemoItem[]>(() => makeInitialItems());
  const [nextId, setNextId] = useState(9);
  const [unrelatedTick, setUnrelatedTick] = useState(0);

  useRenderLogger("KeysReconciliationScenario");

  const orderedItems = useMemo(() => items, [items]);

  return (
    <ProfiledSection id="KeysReconciliationScenario">
      <div className="scenario-layout">
        <h3>Keys and Reconciliation Scenario</h3>
        <p>
          Type into row inputs, then reorder items. Stable keys preserve local
          component identity, while index keys can cause local state to attach to
          the wrong row.
        </p>

        <div className="scenario-toolbar">
          <button
            onClick={() =>
              measure("shuffle-items", () => {
                setItems((prev) => shuffleArray(prev));
              })
            }
          >
            Shuffle order
          </button>

          <button
            onClick={() =>
              measure("prepend-item", () => {
                setItems((prev) => [
                  { id: nextId, label: `Item ${nextId}` },
                  ...prev,
                ]);
                setNextId((prev) => prev + 1);
              })
            }
          >
            Prepend item
          </button>

          <button
            onClick={() =>
              measure("remove-first-item", () => {
                setItems((prev) => prev.slice(1));
              })
            }
          >
            Remove first item
          </button>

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
          <ListPanel
            title="Stable key: item.id"
            items={orderedItems}
            variant="stable"
          />
          <ListPanel
            title="Unstable key: index"
            items={orderedItems}
            variant="index"
          />
        </div>
      </div>
    </ProfiledSection>
  );
}

const rowsWrapStyle: React.CSSProperties = {
  display: "grid",
  gap: 8,
  maxHeight: 360,
  overflow: "auto",
};

const rowStyle: React.CSSProperties = {
  border: "1px solid #dbe2f1",
  borderRadius: 8,
  padding: 8,
  display: "grid",
  gap: 6,
};
