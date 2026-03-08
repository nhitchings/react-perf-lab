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

function CombinedCountConsumer() {
  const value = useContext(CombinedContext);
  useRenderLogger("CombinedCountConsumer");

  if (!value) {
    throw new Error("CombinedContext missing");
  }

  return <div>Combined count consumer: {value.count}</div>;
}

function CombinedTextConsumer() {
  const value = useContext(CombinedContext);
  useRenderLogger("CombinedTextConsumer");

  if (!value) {
    throw new Error("CombinedContext missing");
  }

  return <div>Combined text consumer: {value.text || "(empty)"}</div>;
}

function SplitCountConsumer() {
  const count = useContext(CountContext);
  useRenderLogger("SplitCountConsumer");

  return <div>Split count consumer: {count}</div>;
}

function SplitTextConsumer() {
  const text = useContext(TextContext);
  useRenderLogger("SplitTextConsumer");

  return <div>Split text consumer: {text || "(empty)"}</div>;
}

function CombinedProviderDemo() {
  const measure = useMeasuredAction("ContextBlastRadiusScenario:Combined");
  const [count, setCount] = useState(0);
  const [text, setText] = useState("");

  const value = useMemo(
    () => ({
      count,
      text,
      setCount,
      setText,
    }),
    [count, text]
  );

  useRenderLogger("CombinedProviderDemo");

  return (
    <CombinedContext.Provider value={value}>
      <div style={panelStyle}>
        <h4>Single combined context</h4>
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
        </div>

        <CombinedCountConsumer />
        <CombinedTextConsumer />
      </div>
    </CombinedContext.Provider>
  );
}

function SplitProviderDemo() {
  const measure = useMeasuredAction("ContextBlastRadiusScenario:Split");
  const [count, setCount] = useState(0);
  const [text, setText] = useState("");

  useRenderLogger("SplitProviderDemo");

  return (
    <CountContext.Provider value={count}>
      <SetCountContext.Provider value={setCount}>
        <TextContext.Provider value={text}>
          <SetTextContext.Provider value={setText}>
            <div style={panelStyle}>
              <h4>Split contexts</h4>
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
              </div>

              <SplitCountConsumer />
              <SplitTextConsumer />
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
          In the combined provider, changing one value rerenders all consumers.
          In the split version, consumers subscribe more narrowly.
        </p>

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
};