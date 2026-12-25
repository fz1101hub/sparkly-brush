import { useEffect, useMemo, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton } from "@/components/village-ui";
import { useBrush } from "@/contexts/brush-context";
import { useOptionalFamily } from "@/contexts/family-context-value";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { useSessionKeepAwake } from "@/hooks/use-session-keep-awake";
import type { BrushSession } from "@/lib/brush-types";
import { getBrushStorage } from "@/lib/brush-storage";
import { manualTargetFor } from "@/lib/manual-session-storage";
import { ZONE_KEYS } from "@/lib/session-tips";

const ZONES = ["↗️", "↖️", "↙️", "↘️"];

/** `since`: when the timer last started running, null while paused; `before`: seconds already brushed. */
type SharedTimer = { startedAt: number; since: number | null; before: number };

function SessionKeepAwake() {
  useSessionKeepAwake();
  return null;
}

/**
 * «Fratelli insieme» (voce 46): one guided timer for two or more children brushing side by side;
 * at the end each child gets the session in their own profile. With handles, each one already
 * records its own child: this is for the timer, two handles at once are not supported.
 */
export function SiblingsTogether() {
  const colors = useColors();
  const { t } = useI18n();
  const family = useOptionalFamily();
  const brush = useBrush();
  const { holdForSharedTimer } = brush;
  const [chosen, setChosen] = useState<string[]>(() => (family ? [family.active.id] : []));
  const [timer, setTimer] = useState<SharedTimer | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const saving = useRef(false);
  const target = manualTargetFor(120);
  const profiles = useMemo(() => family?.profiles ?? [], [family?.profiles]);
  const running = timer !== null;

  useEffect(() => (running ? holdForSharedTimer() : undefined), [holdForSharedTimer, running]);

  useEffect(() => {
    if (!timer || timer.since === null) return;
    const { since, before } = timer;
    const read = () => Math.min(target, before + Math.max(0, Math.floor((Date.now() - since) / 1000)));
    const clock = setInterval(() => setElapsed(read()), 250);
    // Like the guided timer: the time spent outside the app is not brushing.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") return;
      clearInterval(clock);
      setElapsed(read());
      setTimer((current) => (current ? { ...current, since: null, before: read() } : current));
    });
    return () => {
      clearInterval(clock);
      subscription.remove();
    };
  }, [timer, target]);

  const finished = running && elapsed >= target;
  useEffect(() => {
    if (!finished || failed || saving.current || !timer) return;
    saving.current = true;
    const names = profiles.filter((profile) => chosen.includes(profile.id)).map((profile) => profile.name);
    // The same id at every attempt: who is already saved is not credited again.
    void Promise.all(chosen.map((profileId) => {
      const session: BrushSession = {
        id: `together-${timer.startedAt}-${profileId}`,
        startedAt: timer.startedAt,
        timeConfidence: "exact",
        rewardPolicy: "completed-only",
        durationSeconds: target,
        targetSeconds: target,
        completed: true,
        source: "manual",
      };
      return getBrushStorage(profileId).saveSessionWithLifetime(session);
    }))
      .then(() => {
        setTimer(null);
        setElapsed(0);
        setMessage(t("together.siblings.saved", { names: names.join(", ") }));
      }, () => {
        setFailed(true);
        setMessage(t("common.actionFailedMessage"));
      })
      .then(() => brush.reloadRealHistory())
      .catch(() => undefined)
      .finally(() => {
        saving.current = false;
      });
  }, [brush, chosen, failed, finished, profiles, t, target, timer]);

  if (profiles.length < 2) {
    return <Text testID="siblings-need-two" style={[styles.text, { color: colors.muted }]}>{t("together.siblings.needTwo")}</Text>;
  }
  const paused = timer !== null && timer.since === null && !finished;
  const zone = Math.min(3, Math.floor(elapsed / (target / 4)));
  const remaining = target - elapsed;
  return (
    <View style={styles.stack}>
      <Text style={[styles.text, { color: colors.muted }]}>{t("together.siblings.text")}</Text>
      <View accessibilityRole="list" style={styles.chips}>
        {profiles.map((profile) => {
          const selected = chosen.includes(profile.id);
          return (
            <Pressable
              key={profile.id}
              testID={`siblings-${profile.id}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected, disabled: running }}
              aria-checked={selected}
              disabled={running}
              onPress={() => setChosen((current) => (selected ? current.filter((id) => id !== profile.id) : [...current, profile.id]))}
              style={[styles.chip, { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primarySoft : colors.surface }]}
            >
              <Text style={[styles.label, { color: colors.foreground }]}>{selected ? "✅ " : ""}{profile.name}</Text>
            </Pressable>
          );
        })}
      </View>
      {running ? (
        <View testID="siblings-timer" style={[styles.timer, { borderColor: colors.border }]}>
          <SessionKeepAwake />
          <Text accessible={false} style={styles.zone}>{ZONES[zone]}</Text>
          {/* The zone is read when it changes; a clock read every second would cover everything else. */}
          <Text testID="siblings-zone" accessibilityLiveRegion="polite" style={[styles.text, { color: colors.foreground }]}>{t("home.timer.activeZonePrompt", { zone: t(ZONE_KEYS[zone]) })}</Text>
          <Text style={[styles.clock, { color: colors.foreground }]}>
            {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
          </Text>
          {paused ? (
            <>
              <Text testID="siblings-paused" style={[styles.text, { color: colors.muted }]}>{t("together.siblings.paused")}</Text>
              <VillageButton
                testID="siblings-resume"
                icon="play-arrow"
                label={t("home.recovery.resume")}
                onPress={() => setTimer((current) => (current ? { ...current, since: Date.now() } : current))}
              />
            </>
          ) : null}
          {failed ? (
            <VillageButton
              testID="siblings-retry"
              icon="refresh"
              label={t("common.retry")}
              onPress={() => {
                setMessage(null);
                setFailed(false);
              }}
            />
          ) : (
            <VillageButton testID="siblings-stop" secondary label={t("together.siblings.stop")} onPress={() => { setTimer(null); setElapsed(0); }} />
          )}
        </View>
      ) : (
        <VillageButton
          testID="siblings-start"
          icon="group"
          label={t("together.siblings.start")}
          disabled={chosen.length < 2 || brush.isActive || brush.demoMode}
          onPress={() => {
            const now = Date.now();
            setMessage(null);
            setElapsed(0);
            setFailed(false);
            setTimer({ startedAt: now, since: now, before: 0 });
          }}
        />
      )}
      {message ? <Text testID="siblings-message" accessibilityLiveRegion="polite" style={[styles.text, { color: colors.foreground }]}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  text: { fontSize: 14, lineHeight: 21 },
  label: { fontSize: 15, lineHeight: 21, fontWeight: "800" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 44, borderWidth: 1.5, borderRadius: 99, paddingHorizontal: 14, justifyContent: "center" },
  timer: { borderWidth: 1, borderRadius: 22, padding: 18, alignItems: "center", gap: 8 },
  zone: { fontSize: 56, lineHeight: 66 },
  clock: { fontSize: 40, lineHeight: 48, fontWeight: "900" },
});
