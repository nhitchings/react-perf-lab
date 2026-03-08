import { useEffect, useRef } from "react";

type ChangeRecord = Record<
  string,
  {
    from: unknown;
    to: unknown;
  }
>;

export function useWhyDidYouUpdate(
  name: string,
  props: Record<string, unknown>
) {
  const previousProps = useRef<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (!previousProps.current) {
      previousProps.current = props;
      return;
    }

    const changes: ChangeRecord = {};

    const allKeys = new Set([
      ...Object.keys(previousProps.current),
      ...Object.keys(props),
    ]);

    for (const key of allKeys) {
      if (previousProps.current[key] !== props[key]) {
        changes[key] = {
          from: previousProps.current[key],
          to: props[key],
        };
      }
    }

    if (Object.keys(changes).length > 0) {
      console.log(`[why-did-you-update] ${name}`, changes);
    }

    previousProps.current = props;
  });
}