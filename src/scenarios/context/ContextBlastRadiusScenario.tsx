// src/scenarios/context/ContextBlastRadiusScenario.tsx

import React, { createContext, useContext, useMemo, useState } from "react";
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

const CountContext = createContext<number>(0);
const SetCountContext =
  createContext<React.Dispatch<React.SetStateAction<number>>>(() => undefined);

const TextContext = createContext<string>("");
const SetTextContext =
  createContext<React.Dispatch<React.SetStateAction<string>>>(() => undefined);

const CombinedCountConsumer = React.memo(function CombinedCountConsumer() {
  const value = useContext(CombinedContext);
  useRenderLogger("CombinedCountConsumer");

  if (!value) {
    throw new Error("CombinedContext missing");
  }

  return <div>Combined count consumer: {value.count}</div>;
});

const CombinedTextConsumer = React.memo(function CombinedTextConsumer() {
  const value = useContext(CombinedContext);
  useRenderLogger("CombinedTextConsumer");

  if (!value) {
    throw new Error("CombinedContext missing");
  }

  return <div>Combined text consumer: {value.text || "(empty)"}</div>;
});

const SplitCountConsumer = React.memo(function SplitCountConsumer() {
  const count = useContext(CountContext);
  useRenderLogger("SplitCountConsumer");

  return <div>Split count consumer: {count}</div>;
});

const SplitTextConsumer = React.memo(function SplitTextConsumer() {
  const text = useContext(TextContext);
  useRenderLogger("SplitTextConsumer");

  return <div>Split text consumer: {text || "(empty)"}</div>;
});

function CombinedProviderDemo() {
  const measure = useMeasuredAction("ContextBlastRadiusScenario:Combined");
  const [count, setCount] = useState(0);
  const [text, setText] = useState("");
  const [themeTick, setThemeTick] = useState(0);

  useRenderLogger("CombinedProviderDemo");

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
        <h4>Single combined context</h4>
        <p style={descriptionStyle}>
          Both consumers subscribe to the same context value object. Changing
          either field should rerender both memoized consumers.
        </p>

        <div style={toolbarStyle}>
          <button
            onClick={() =>
              measure("combined-increment-count", () => {
                setCount((prev) => prev + 1);
              })
            }
          >
            Increment count
          </button>

          <input
            value={text}
            onChange={(event) =>
              measure("combined-change-text", () => {
                setText(event.target.value);
              })
            }
            placeholder="Change text"
          />

          <button
            onClick={() =>
              measure("combined-unrelated-parent-update", () => {
                setThemeTick((prev) => prev + 1);
              })
            }
          >
            Unrelated parent update ({themeTick})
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

function SplitProviderDemo() {
  const measure = useMeasuredAction("ContextBlastRadiusScenario:Split");
  const [count, setCount] = useState(0);
  const [text, setText] = useState("");
  const [themeTick, setThemeTick] = useState(0);

  useRenderLogger("SplitProviderDemo");

  return (
    <CountContext.Provider value={count}>
      <SetCountContext.Provider value={setCount}>
        <TextContext.Provider value={text}>
          <SetTextContext.Provider value={setText}>
            <div style={panelStyle}>
              <h4>Split contexts</h4>
              <p style={descriptionStyle}>
                Each consumer subscribes to a narrower context. Changing text
                should not rerender the memoized count consumer, and changing
                count should not rerender the memoized text consumer.
              </p>

              <div style={toolbarStyle}>
                <button
                  onClick={() =>
                    measure("split-increment-count", () => {
                      setCount((prev) => prev + 1);
                    })
                  }
                >
                  Increment count
                </button>

                <input
                  value={text}
                  onChange={(event) =>
                    measure("split-change-text", () => {
                      setText(event.target.value);
                    })
                  }
                  placeholder="Change text"
                />

                <button
                  onClick={() =>
                    measure("split-unrelated-parent-update", () => {
                      setThemeTick((prev) => prev + 1);
                    })
                  }
                >
                  Unrelated parent update ({themeTick})
                </button>
              </div>

              <div style={stackStyle}>
                <SplitCountConsumer />
                <SplitTextConsumer />
              </div>
            </div>
          </SetTextContext.Provider>
        </TextContext.Provider>
      </SetCountContext.Provider>
    </CountContext.Provider>
  );
}

export function ContextBlastRadiusScenario() {
  useRenderLogger("ContextBlastRadiusScenario");

  return (
    <ProfiledSection id="ContextBlastRadiusScenario">
      <div style={scenarioStyle}>
        <h3>Context Blast Radius Scenario</h3>
        <p>
          This version isolates parent rerenders from context-driven rerenders.
          The consumers are memoized, so unrelated parent updates should not
          rerender them. That makes the context subscription difference visible.
        </p>

        <ul style={listStyle}>
          <li>
            In the <strong>combined</strong> version, changing count or text
            should rerender both consumers.
          </li>
          <li>
            In the <strong>split</strong> version, changing count should rerender
            only the count consumer, and changing text should rerender only the
            text consumer.
          </li>
          <li>
            The <strong>unrelated parent update</strong> button should rerender
            the provider demo, but not the memoized consumers.
          </li>
        </ul>

        <div style={twoColumnStyle}>
          <CombinedProviderDemo />
          <SplitProviderDemo />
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