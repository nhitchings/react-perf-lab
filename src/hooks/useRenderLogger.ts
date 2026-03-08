import { useEffect, useRef } from "react";
import { metricsStore } from "../perf/metricsStore";

export function useRenderLogger(name: string) {
  const countRef = useRef(0);

  useEffect(() => {
    countRef.current += 1;

    metricsStore.recordRender(name, countRef.current);

    console.log(`[render] ${name} -> ${countRef.current}`);
  });
}