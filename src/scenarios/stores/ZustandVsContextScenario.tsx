import React, { createContext, useContext, useMemo, useState } from "react";
import { create } from "zustand";
import { useMeasuredAction } from "../../hooks/useMeasuredAction";
import { useRenderLogger } from "../../hooks/useRenderLogger";
import { ProfiledSection } from "../../perf/ProfiledSection";

type CombinedContextValue = {
  count: number;
  text: string;
  setCount: React.Dispatch<React.SetStateAction<number>>;
  setText: React.Dispatch<React.SetStateAction<string>>;
};

const CombinedContext = createContext<CombinedContextValue | null>(null);

type ZustandStore = {
  count: number;
  text: string;
  setCount: (updater: number | ((prev: number) => number)) => void;
  setText: (value: string) => void;
  reset: () => void;
};

const useZustandDemoStore = create<ZustandStore>((set) => ({
  count: 0,
  text: "",
  setCount: (updater) =>
    set((state) => ({
      count:
        typeof updater === "function"
          ? (updater as (prev: number) => number)(state.count)
          : updater,
    })),
  setText: (value) => set({ text: value }),
  reset: () => set({ count: 0, text: "" }),
}));

const CombinedCountConsumer = React.memo(function CombinedCountConsumer() {
  const value = useContext(CombinedContext);
  useRenderLogger("ZustandVsContext:CombinedCountConsumer");

  if (!value) {
    throw new Error("CombinedContext missing");
  }

  return <div>Context count consumer: {value.count}</div>;
});

const CombinedTextConsumer = React.memo(function CombinedTextConsumer() {
  const value = useContext(CombinedContext);
  useRenderLogger("ZustandVsContext:CombinedTextConsumer");

  if (!value) {
    throw new Error("CombinedContext missing");
  }

  return <div>Context text consumer: {value.text || "(empty)"}</div>;
});

const ZustandCountConsumer = React.memo(function ZustandCountConsumer() {
  const count = useZustandDemoStore((state) => state.count);
  useRenderLogger("ZustandVsContext:ZustandCountConsumer");

  return <div>Zustand count consumer: {count}</div>;
});

const ZustandTextConsumer = React.memo(function ZustandTextConsumer() {
  const text = useZustandDemoStore((state) => state.text);
  useRenderLogger("ZustandVsContext:ZustandTextConsumer");

  return <div>Zustand text consumer: {text || "(empty)"}</div>;
});

function CombinedContextDemo() {
  const measure = useMeasuredAction("ZustandVsContextScenario:CombinedContext");
  const [count, setCount] = useState(0);
  const [text, setText] = useState("");
  const [unrelated, setUnrelated] = useState(0);

  useRenderLogger("ZustandVsContext:CombinedContextDemo");

  const value = useMemo(
    () => ({
      count,
      text,
      setCount,
      setText,
    }),
    [count, text]
  );

  return (
    <CombinedContext.Provider value={value}>
      <div style={panelStyle}>
        <h4>Combined Context</h4>
        <p style={descriptionStyle}>
          One provider value object. Changing either field rerenders both
          consumers.
        </p>

        <div style={toolbarStyle}>
          <button
            onClick={() =>
              measure("context-increment-count", () => {
                setCount((prev) => prev + 1);
              })
            }
          >
            Increment count
          </button>

          <input
            value={text}
            onChange={(event) =>
              measure("context-change-text", () => {
                setText(event.target.value);
              })
            }
            placeholder="Change text"
          />

          <button
            onClick={() =>
              measure("context-unrelated-parent-update", () => {
                setUnrelated((prev) => prev + 1);
              })
            }
          >
            Unrelated parent update ({unrelated})
          </button>
        </div>

        <div style={stackStyle}>
          <CombinedCountConsumer />
          <CombinedTextConsumer />
        </div>
      </div>
    </CombinedContext.Provider>
  );
}

function ZustandDemo() {
  const measure = useMeasuredAction("ZustandVsContextScenario:Zustand");
  const count = useZustandDemoStore((state) => state.count);
  const text = useZustandDemoStore((state) => state.text);
  const setCount = useZustandDemoStore((state) => state.setCount);
  const setText = useZustandDemoStore((state) => state.setText);
  const reset = useZustandDemoStore((state) => state.reset);
  const [unrelated, setUnrelated] = useState(0);

  useRenderLogger("ZustandVsContext:ZustandDemo");

  return (
    <div style={panelStyle}>
      <h4>Zustand Selectors</h4>
      <p style={descriptionStyle}>
        Each consumer subscribes to a selector. Changing text should not rerender
        the count consumer, and changing count should not rerender the text
        consumer.
      </p>

      <div style={toolbarStyle}>
        <button
          onClick={() =>
            measure("zustand-increment-count", () => {
              setCount((prev) => prev + 1);
            })
          }
        >
          Increment count
        </button>

        <input
          value={text}
          onChange={(event) =>
            measure("zustand-change-text", () => {
              setText(event.target.value);
            })
          }
          placeholder="Change text"
        />

        <button
          onClick={() =>
            measure("zustand-unrelated-parent-update", () => {
              setUnrelated((prev) => prev + 1);
            })
          }
        >
          Unrelated parent update ({unrelated})
        </button>

        <button
          onClick={() =>
            measure("zustand-reset", () => {
              reset();
            })
          }
        >
          Reset store
        </button>
      </div>

      <div style={metaStyle}>
        <div>Store count: {count}</div>
        <div>Store text: {text || "(empty)"}</div>
      </div>

      <div style={stackStyle}>
        <ZustandCountConsumer />
        <ZustandTextConsumer />
      </div>
    </div>
  );
}

export function ZustandVsContextScenario() {
  useRenderLogger("ZustandVsContextScenario");

  return (
    <ProfiledSection id="ZustandVsContextScenario">
      <div style={scenarioStyle}>
        <h3>Zustand vs Context Scenario</h3>
        <p>
          This compares a single combined context against Zustand selector-based
          subscriptions.
        </p>

        <ul style={listStyle}>
          <li>
            In <strong>Combined Context</strong>, changing count or text should
            rerender both consumers.
          </li>
          <li>
            In <strong>Zustand</strong>, changing count should rerender only the
            count consumer, and changing text should rerender only the text
            consumer.
          </li>
          <li>
            The <strong>unrelated parent update</strong> button should rerender
            the demo container, but not the memoized consumers.
          </li>
        </ul>

        <div style={twoColumnStyle}>
          <CombinedContextDemo />
          <ZustandDemo />
        </div>
      </div>
    </ProfiledSection>
  );
}

const scenarioStyle: React.CSSProperties = {
  display: "grid",
  gap: 16,
};

const twoColumnStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: 24,
};

const toolbarStyle: React.CSSProperties = {
  display: "flex",
  gap: 12,
  flexWrap: "wrap",
};

const panelStyle: React.CSSProperties = {
  border: "1px solid #ccc",
  borderRadius: 8,
  padding: 12,
  display: "grid",
  gap: 12,
};

const stackStyle: React.CSSProperties = {
  display: "grid",
  gap: 8,
};

const metaStyle: React.CSSProperties = {
  display: "grid",
  gap: 4,
  fontSize: 14,
  opacity: 0.9,
};

const descriptionStyle: React.CSSProperties = {
  margin: 0,
  opacity: 0.85,
};

const listStyle: React.CSSProperties = {
  margin: 0,
  paddingLeft: 20,
  display: "grid",
  gap: 6,
};