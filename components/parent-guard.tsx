import { useFocusEffect, useRouter } from "expo-router";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";

import { ParentChallengeCard } from "@/components/parent-challenge-card";
import { VillageButton } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useBack } from "@/hooks/use-back";
import { PARENT_GATE_UNLOCK_MS } from "@/lib/parent-gate";

/**
 * Keeps a parent screen behind the challenge while the gate is on, also when the screen is
 * opened through a deep link. A solved challenge keeps every parent area open for a while: whoever
 * is on a screen may stay there, but the screens stay mounted under the tabs, so the check is made
 * again at every visit and when the phone comes back after being left aside.
 */
export function ParentGuard({ children }: { children: ReactNode }) {
  const { enabled, isUnlocked, unlock, lock } = useParentGate();
  const { t } = useI18n();
  const goBack = useBack();
  const router = useRouter();
  const [open, setOpen] = useState(isUnlocked);
  const leftAt = useRef<number | null>(null);

  useFocusEffect(useCallback(() => {
    setOpen(!enabled || isUnlocked());
  }, [enabled, isUnlocked]));

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") {
        leftAt.current ??= Date.now();
      } else if (state === "active") {
        // A share sheet or the file picker takes less: the parent finds the screen as it was.
        if (leftAt.current !== null && Date.now() - leftAt.current >= PARENT_GATE_UNLOCK_MS) setOpen(isUnlocked());
        leftAt.current = null;
      }
    });
    return () => subscription.remove();
  }, [isUnlocked]);

  if (!enabled || open) return children;
  return (
    <View testID="parent-guard" style={styles.container}>
      <ParentChallengeCard
        lock={lock}
        cancelLabel={t("parentGate.back")}
        onCancel={goBack}
        onSolved={() => {
          unlock();
          setOpen(true);
        }}
      />
      {/* An accident does not wait for a multiplication. */}
      <VillageButton testID="parent-guard-first-aid" secondary icon="medical-services" label={t("firstAid.title")} onPress={() => router.push("/(tabs)/first-aid")} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", gap: 14, paddingHorizontal: 20, paddingVertical: 24 },
});
