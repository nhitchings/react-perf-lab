import { useEffect, useMemo, useState } from "react";
import { useMeasuredAction } from "../../hooks/useMeasuredAction";
import { useRenderLogger } from "../../hooks/useRenderLogger";
import { ProfiledSection } from "../../perf/ProfiledSection";

type ServerRow = {
  id: number;
  name: string;
  team: "alpha" | "beta";
};

type ServerResult = {
  rows: ServerRow[];
  manualRequests: number;
  cachedRequests: number;
};

let manualRequestCount = 0;
let cachedRequestCount = 0;

function fakeRows(query: string, page: number) {
  return Array.from({ length: 18 }, (_, index) => {
    const id = page * 100 + index + 1;
    return {
      id,
      name: `${query || "user"}-${id}`,
      team: id % 2 === 0 ? "alpha" : "beta",
    } satisfies ServerRow;
  });
}

async function manualFetchUsers(query: string, page: number): Promise<ServerResult> {
  manualRequestCount += 1;
  const latency = 160 + Math.round(Math.random() * 120);
  await new Promise((resolve) => setTimeout(resolve, latency));
  return {
    rows: fakeRows(query, page),
    manualRequests: manualRequestCount,
    cachedRequests: cachedRequestCount,
  };
}

const dataCache = new Map<string, ServerResult>();
const inflightCache = new Map<string, Promise<ServerResult>>();

async function cachedFetchUsers(query: string, page: number): Promise<ServerResult> {
  const key = `${query}::${page}`;
  const cached = dataCache.get(key);
  if (cached) {
    return cached;
  }

  const inflight = inflightCache.get(key);
  if (inflight) {
    return inflight;
  }

  const pending = (async () => {
    cachedRequestCount += 1;
    const latency = 160 + Math.round(Math.random() * 120);
    await new Promise((resolve) => setTimeout(resolve, latency));
    const result = {
      rows: fakeRows(query, page),
      manualRequests: manualRequestCount,
      cachedRequests: cachedRequestCount,
    } satisfies ServerResult;
    dataCache.set(key, result);
    return result;
  })();

  inflightCache.set(key, pending);
  try {
    return await pending;
  } finally {
    inflightCache.delete(key);
  }
}

function useManualServerData(query: string, page: number) {
  const [result, setResult] = useState<ServerResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setLoading(true);
      }
    });
    manualFetchUsers(query, page)
      .then((data) => {
        if (!active) {
          return;
        }
        setResult(data);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [query, page]);

  return { result, loading };
}

function useCachedServerData(query: string, page: number) {
  const [result, setResult] = useState<ServerResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setLoading(true);
      }
    });
    cachedFetchUsers(query, page)
      .then((data) => {
        if (!active) {
          return;
        }
        setResult(data);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [query, page]);

  return { result, loading };
}

function ManualConsumer({ query, page, label }: { query: string; page: number; label: string }) {
  const { result, loading } = useManualServerData(query, page);
  useRenderLogger(`ServerStateManualVsCache:Manual:${label}`);

  return (
    <div style={consumerStyle}>
      <strong>{label}</strong>
      <div>{loading ? "Loading..." : `${result?.rows.length ?? 0} rows`}</div>
    </div>
  );
}

function CachedConsumer({ query, page, label }: { query: string; page: number; label: string }) {
  const { result, loading } = useCachedServerData(query, page);
  useRenderLogger(`ServerStateManualVsCache:Cached:${label}`);

  return (
    <div style={consumerStyle}>
      <strong>{label}</strong>
      <div>{loading ? "Loading..." : `${result?.rows.length ?? 0} rows`}</div>
    </div>
  );
}

function ManualPanel({ query, page }: { query: string; page: number }) {
  useRenderLogger("ServerStateManualVsCache:ManualPanel");

  return (
    <div className="scenario-panel">
      <h4>Manual useEffect Fetch</h4>
      <p className="scenario-description">
        Two consumers fetch the same key independently, causing duplicate
        requests.
      </p>
      <div>Manual request count: {manualRequestCount}</div>
      <ManualConsumer query={query} page={page} label="Manual Consumer A" />
      <ManualConsumer query={query} page={page} label="Manual Consumer B" />
    </div>
  );
}

function CachedPanel({ query, page }: { query: string; page: number }) {
  useRenderLogger("ServerStateManualVsCache:CachedPanel");

  return (
    <div className="scenario-panel">
      <h4>Shared Cache (Query-style)</h4>
      <p className="scenario-description">
        Consumers share in-flight and cached responses for the same key.
      </p>
      <div>Cached request count: {cachedRequestCount}</div>
      <CachedConsumer query={query} page={page} label="Cached Consumer A" />
      <CachedConsumer query={query} page={page} label="Cached Consumer B" />
    </div>
  );
}

export function ServerStateManualVsCacheScenario() {
  const measure = useMeasuredAction("ServerStateManualVsCacheScenario");
  const [query, setQuery] = useState("user");
  const [page, setPage] = useState(1);
  const [unrelatedTick, setUnrelatedTick] = useState(0);
  const [cacheBuster, setCacheBuster] = useState(0);

  useRenderLogger("ServerStateManualVsCacheScenario");

  const requestKey = useMemo(() => `${query}:${page}:${cacheBuster}`, [query, page, cacheBuster]);

  return (
    <ProfiledSection id="ServerStateManualVsCacheScenario">
      <div className="scenario-layout">
        <h3>Server State: Manual vs Shared Cache Scenario</h3>
        <p>
          Compare duplicate manual requests against deduped cached requests when
          multiple consumers read the same server key.
        </p>

        <div className="scenario-toolbar">
          <input
            value={query}
            onChange={(event) =>
              measure("change-query", () => {
                setQuery(event.target.value);
              })
            }
            placeholder="Query key"
          />

          <button
            onClick={() =>
              measure("next-page", () => {
                setPage((prev) => prev + 1);
              })
            }
          >
            Next page ({page})
          </button>

          <button
            onClick={() =>
              measure("refetch-same-key", () => {
                setCacheBuster((prev) => prev + 1);
                dataCache.clear();
                inflightCache.clear();
              })
            }
          >
            Clear cache + refetch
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

        <div className="metrics-subtext">Current request key: {requestKey}</div>

        <div className="scenario-two-column">
          <ManualPanel query={query} page={page} />
          <CachedPanel query={query} page={page} />
        </div>
      </div>
    </ProfiledSection>
  );
}

const consumerStyle: React.CSSProperties = {
  border: "1px solid #dbe2f1",
  borderRadius: 8,
  padding: 8,
  display: "grid",
  gap: 4,
};
