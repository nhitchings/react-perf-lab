import { memo, useCallback, useMemo, useState } from "react";
import { useMeasuredAction } from "../../hooks/useMeasuredAction";
import { useRenderLogger } from "../../hooks/useRenderLogger";
import { useWhyDidYouUpdate } from "../../hooks/useWhyDidYouUpdate";
import { ProfiledSection } from "../../perf/ProfiledSection";

type RowData = {
  id: number;
  name: string;
};

type RowPropsInline = {
  row: RowData;
  selected: boolean;
  onSelect: () => void;
  label: string;
};

type RowPropsStable = {
  row: RowData;
  selected: boolean;
  onSelectById: (id: number) => void;
  label: string;
};

const MemoRowInline = memo(function MemoRowInline({
  row,
  selected,
  onSelect,
  label,
}: RowPropsInline) {
  useRenderLogger(`MemoRowInline:${label}:${row.id}`);
  useWhyDidYouUpdate(`MemoRowInline:${label}:${row.id}`, {
    row,
    selected,
    onSelect,
  });

  return (
    <div style={rowStyle}>
      <button onClick={onSelect}>
        {selected ? "✅" : "⬜"} {label} - {row.name}
      </button>
    </div>
  );
});

const MemoRowStable = memo(function MemoRowStable({
  row,
  selected,
  onSelectById,
  label,
}: RowPropsStable) {
  useRenderLogger(`MemoRowStable:${label}:${row.id}`);
  useWhyDidYouUpdate(`MemoRowStable:${label}:${row.id}`, {
    row,
    selected,
    onSelectById,
  });

  return (
    <div style={rowStyle}>
      <button onClick={() => onSelectById(row.id)}>
        {selected ? "✅" : "⬜"} {label} - {row.name}
      </button>
    </div>
  );
});

export function RowCallbackScenario() {
  const measure = useMeasuredAction("RowCallbackScenario");
  const [selectedInline, setSelectedInline] = useState<number | null>(null);
  const [selectedStable, setSelectedStable] = useState<number | null>(null);
  const [unrelated, setUnrelated] = useState(0);

  useRenderLogger("RowCallbackScenario");

  const rows = useMemo<RowData[]>(
    () =>
      Array.from({ length: 25 }, (_, index) => ({
        id: index + 1,
        name: `Row ${index + 1}`,
      })),
    []
  );

  const handleStableSelect = useCallback(
    (id: number) => {
      measure("stable-select-row", () => {
        setSelectedStable(id);
      });
    },
    [measure]
  );

  return (
    <ProfiledSection id="RowCallbackScenario">
      <div style={scenarioStyle}>
        <h3>Row Callback Scenario</h3>
        <p>
          Update unrelated state and select rows. Watch how inline callbacks
          create more rerender pressure.
        </p>

        <div style={toolbarStyle}>
          <button
            onClick={() =>
              measure("update-unrelated-row-scenario-state", () => {
                setUnrelated((prev) => prev + 1);
              })
            }
          >
            Update unrelated state ({unrelated})
          </button>
        </div>

        <div style={twoColumnStyle}>
          <div>
            <h4>Inline callback per row</h4>
            {rows.map((row) => (
              <MemoRowInline
                key={`inline-${row.id}`}
                row={row}
                label="Inline"
                selected={selectedInline === row.id}
                onSelect={() =>
                  measure("inline-select-row", () => {
                    setSelectedInline(row.id);
                  })
                }
              />
            ))}
          </div>

          <div>
            <h4>Stable shared callback</h4>
            {rows.map((row) => (
              <MemoRowStable
                key={`stable-${row.id}`}
                row={row}
                label="Stable"
                selected={selectedStable === row.id}
                onSelectById={handleStableSelect}
              />
            ))}
          </div>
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

const rowStyle: React.CSSProperties = {
  marginBottom: 8,
};