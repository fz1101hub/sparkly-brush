import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { localDateKey, utcOffsetMinutesAt } from "@/lib/day-progress";

const DAY_CHECK_INTERVAL_MS = 60_000;

/**
 * A timestamp inside the current local day that changes only when the day does (or the time zone,
 * after a journey): within a minute of local midnight, and as soon as the app returns to the foreground on a new day (timers do not
 * run while the app is suspended).
 *
 * Pass it to "today" computations instead of reading the clock during render: the React Compiler
 * and `useMemo` memoize them on their data alone, so a clock read in render keeps yesterday's
 * missions and counters on screen after midnight until the history changes.
 */
export function useCurrentDayTimestamp(): number {
  const [{ timestamp }, setCurrent] = useState(() => ({ timestamp: Date.now(), offset: utcOffsetMinutesAt(Date.now()) }));

  useEffect(() => {
    const refresh = () => {
      const now = Date.now();
      const offset = utcOffsetMinutesAt(now);
      setCurrent((current) => (
        current.offset === offset && localDateKey(current.timestamp) === localDateKey(now) ? current : { timestamp: now, offset }
      ));
    };
    const interval = setInterval(refresh, DAY_CHECK_INTERVAL_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  return timestamp;
}
