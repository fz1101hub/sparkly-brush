import { useEffect, useState } from "react";

import { voiceLanguages } from "@/lib/speech";

/** The languages the phone can read aloud; empty until it answers. */
export function useVoiceLanguages(): readonly string[] {
  const [languages, setLanguages] = useState<readonly string[]>([]);
  useEffect(() => {
    let wanted = true;
    void voiceLanguages().then((list) => {
      if (wanted) setLanguages(list);
    });
    return () => {
      wanted = false;
    };
  }, []);
  return languages;
}
