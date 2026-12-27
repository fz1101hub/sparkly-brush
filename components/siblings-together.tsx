import { useEffect, useMemo, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton } from "@/components/village-ui";
import { useBrush } from "@/contexts/brush-context";
import { useOptionalFamily } from "@/contexts/family-context-value";
import { useGrownUps } from "@/contexts/grown-ups-context";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { useSessionKeepAwake } from "@/hooks/use-session-keep-awake";
import type { BrushSession } from "@/lib/brush-types";
import { getBrushStorage } from "@/lib/brush-storage";
import { withBrushing } from "@/lib/grown-ups";
import { manualTargetFor } from "@/lib/manual-session-storage";
import { ZONE_KEYS } from "@/lib/session-tips";

const ZONES = ["↗️", "↖️", "↙️", "↘️"];
/** A friend who sleeps over: guided like the others, but nothing is saved about them. */
const GUEST = "guest";

/** `since`: when the timer last started running, null while paused; `before`: seconds already brushed. */
type SharedTimer = { startedAt: number; since: number | null; before: number };

function SessionKeepAwake() {
  useSessionKeepAwake();
  return null;
}

/**
 * «Tutti insieme» (voce 46): one guided timer for two or more people brushing side by side; at the
 * end each child gets the session in their own profile and each grown-up in their own history.
 * With handles, each one already records its own child: this is for the timer, two handles at once
 * are not supported. `grownUpsOnly`: the timer of the grown-ups' screen, also for one alone.
 * `guest`: opened for a friend who sleeps over, who can also brush alone.
 */
export function SiblingsTogether({ grownUpsOnly = false, guest = false }: { grownUpsOnly?: boolean; guest?: boolean }) {
  const colors = useColors();
  const { t } = useI18n();
  const family = useOptionalFamily();
  const brush = useBrush();
  const { holdForSharedTimer } = brush;
  const grownUps = useGrownUps();
  const usual = guest ? [GUEST] : family && !grownUpsOnly ? [family.active.id] : [];
  const [picked, setChosen] = useState<string[]>(usual);
  const [timer, setTimer] = useState<SharedTimer | null>(null);
  // The screen stays mounted: opened for a guest, or no longer for one, it chooses again, once a
  // running timer is over. A guest left chosen would brush in a child's place, and nothing is saved.
  const [openedFor, setOpenedFor] = useState(guest);
  if (openedFor !== guest && !timer) {
    setOpenedFor(guest);
    setChosen(usual);
  }
  const [elapsed, setElapsed] = useState(0);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const saving = useRef(false);
  const target = manualTargetFor(120);
  const adults = grownUps.data.people;
  const profiles = useMemo(
    () => [...(grownUpsOnly ? [] : family?.profiles ?? []), ...adults, ...(grownUpsOnly ? [] : [{ id: GUEST, name: t("guest.name") }])],
    [adults, family?.profiles, grownUpsOnly, t],
  );
  // The only grown-up there is does not need to be chosen; one who was removed is not chosen any more.
  const chosen = useMemo(
    () => (grownUpsOnly && adults.length === 1 ? [adults[0].id] : picked.filter((id) => profiles.some((profile) => profile.id === id))),
    [adults, grownUpsOnly, picked, profiles],
  );
  const hasGuest = chosen.includes(GUEST);
  const minimum = grownUpsOnly || hasGuest ? 1 : 2;
  const { apply: applyGrownUps } = grownUps;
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
    const saved = chosen.filter((id) => id !== GUEST);
    const names = profiles.filter((profile) => saved.includes(profile.id)).map((profile) => profile.name);
    // The same id at every attempt: who is already saved is not credited again.
    void Promise.all(saved.map((profileId) => {
      if (adults.some((adult) => adult.id === profileId)) {
        return applyGrownUps((previous) => withBrushing(previous, profileId, timer.startedAt, target));
      }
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
        setMessage([
          ...(names.length ? [t("together.siblings.saved", { names: names.join(", ") })] : []),
          ...(hasGuest ? [t("guest.done")] : []),
        ].join(" "));
      }, () => {
        setFailed(true);
        setMessage(t("common.actionFailedMessage"));
      })
      .then(() => brush.reloadRealHistory())
      .catch(() => undefined)
      .finally(() => {
        saving.current = false;
      });
  }, [adults, applyGrownUps, brush, chosen, failed, finished, hasGuest, profiles, t, target, timer]);

  if (!profiles.length) return null;
  const paused = timer !== null && timer.since === null && !finished;
  const zone = Math.min(3, Math.floor(elapsed / (target / 4)));
  const remaining = target - elapsed;
  return (
    <View style={styles.stack}>
      <Text style={[styles.text, { color: colors.muted }]}>{t(grownUpsOnly ? "grownUps.timerText" : "together.siblings.text")}</Text>
      {grownUpsOnly ? null : <Text testID="guest-text" style={[styles.text, { color: colors.muted }]}>{t("guest.text")}</Text>}
      {profiles.length > 1 || !grownUpsOnly ? <View role="group" style={styles.chips}>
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
      </View> : null}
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
          label={t(chosen.length < 2 && (grownUpsOnly || hasGuest) ? "grownUps.start" : "together.siblings.start")}
          disabled={chosen.length < minimum || brush.isActive || brush.demoMode}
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
