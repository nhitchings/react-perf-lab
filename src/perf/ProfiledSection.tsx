import { Profiler, type ReactNode } from "react";
import { metricsStore } from "./metricsStore";

type ProfiledSectionProps = {
  id: string;
  children: ReactNode;
};

export function ProfiledSection({
  id,
  children,
}: ProfiledSectionProps) {
  return (
    <Profiler
      id={id}
      onRender={(
        profilerId,
        phase,
        actualDuration,
        baseDuration,
        startTime,
        commitTime
      ) => {
        metricsStore.recordProfiler({
          id: profilerId,
          phase,
          actualDuration,
          baseDuration,
          startTime,
          commitTime,
          timestamp: Date.now(),
        });

        console.log("[profiler]", {
          id: profilerId,
          phase,
          actualDuration,
          baseDuration,
          startTime,
          commitTime,
        });
      }}
    >
      {children}
    </Profiler>
  );
}