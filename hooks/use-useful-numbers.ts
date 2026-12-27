import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { useExtras } from "@/contexts/extras-context";
import { useOptionalFamily } from "@/contexts/family-context-value";
import { getExtrasStorage } from "@/lib/extras";
import { phoneLink } from "@/lib/first-aid";

export type UsefulNumbers = { dentist: string; doctor: string };
const NONE: UsefulNumbers = { dentist: "", doctor: "" };
const usable = (number: string) => (phoneLink(number) ? number : "");

/**
 * The numbers to call. Each child has their own dentist, but a number written only for a brother or
 * a sister is better than none: `others` holds it, `known` is what to call for this child.
 */
export function useUsefulNumbers(): { known: UsefulNumbers; others: UsefulNumbers; ready: boolean } {
  const { extras, ready } = useExtras();
  const family = useOptionalFamily();
  const [others, setOthers] = useState<UsefulNumbers | null>(null);
  const activeId = family?.active.id;
  const profiles = family?.profiles;
  useFocusEffect(useCallback(() => {
    let active = true;
    const ids = (profiles ?? []).map((profile) => profile.id).filter((id) => id !== activeId);
    void Promise.all(ids.map((id) => getExtrasStorage(id).load())).then((list) => {
      if (!active) return;
      setOthers({
        dentist: list.map((item) => usable(item.clinic.phone)).find(Boolean) ?? "",
        doctor: list.map((item) => usable(item.doctorPhone)).find(Boolean) ?? "",
      });
    }, () => {
      if (active) setOthers(NONE);
    });
    return () => {
      active = false;
    };
  }, [activeId, profiles]));
  const found = others ?? NONE;
  return {
    known: { dentist: usable(extras.clinic.phone) || found.dentist, doctor: usable(extras.doctorPhone) || found.doctor },
    others: found,
    ready: ready && others !== null,
  };
}
