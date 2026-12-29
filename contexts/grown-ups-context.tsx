import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { changeGrownUps, loadGrownUps, NO_GROWN_UPS, type GrownUps } from "@/lib/grown-ups";

type GrownUpsContextValue = {
  ready: boolean;
  data: GrownUps;
  /** A change computed from what is saved now; shown once saved. */
  apply: (change: (previous: GrownUps) => GrownUps) => Promise<void>;
};

const FALLBACK: GrownUpsContextValue = { ready: false, data: NO_GROWN_UPS, apply: async () => undefined };
const GrownUpsContext = createContext<GrownUpsContextValue>(FALLBACK);

/** The grown-ups' brushings: one record for the family, read again when the child changes. */
export function GrownUpsProvider({ children }: PropsWithChildren) {
  const [data, setData] = useState<GrownUps>(NO_GROWN_UPS);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    void loadGrownUps().then((saved) => {
      if (!active) return;
      setData(saved);
      setReady(true);
    }, () => undefined);
    return () => {
      active = false;
    };
  }, []);
  const apply = useCallback(async (change: (previous: GrownUps) => GrownUps) => {
    setData(await changeGrownUps(change));
    setReady(true);
  }, []);
  const value = useMemo(() => ({ ready, data, apply }), [apply, data, ready]);
  return <GrownUpsContext.Provider value={value}>{children}</GrownUpsContext.Provider>;
}

/** Outside the provider (isolated components and tests) there are no grown-ups. */
export function useGrownUps(): GrownUpsContextValue {
  return useContext(GrownUpsContext);
}
