import { useEffect, useState } from "react";

import type { FamilyRecord } from "@/lib/family-record";

/** What is saved for the family, null until it is read; it follows the changes of other screens. */
export function useFamilyRecord<T>(record: FamilyRecord<T>): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    let active = true;
    const unsubscribe = record.subscribe(setValue);
    void record.load().then((saved) => { if (active) setValue(saved); }, () => undefined);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [record]);
  return value;
}
