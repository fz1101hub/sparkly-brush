import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { CelebrationBurst } from "@/components/celebration-burst";
import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useBrushingMoments } from "@/hooks/use-brushing-moments";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey } from "@/lib/day-progress";
import { newNoteId } from "@/lib/dental-notes";
import { confirmDestructive } from "@/lib/dialogs";
import { speak } from "@/lib/speech";
import { alreadyDone, clueText, clueWhere, cluesEarned, HUNT_STEPS, HUNT_TEXTS, huntPlaces, MAX_CLUE_TEXT, nextPlace, type HuntClue, type HuntSteps, type TreasureHunt as Hunt } from "@/lib/treasure-hunt";

/** The hunt as the child sees it; preparing it and the hiding places are for the grown-ups. */
export function TreasureHunt() {
  const { extras, ready } = useExtras();
  const { requireParent } = useParentGate();
  const { t } = useI18n();
  const colors = useColors();
  const [preparing, setPreparing] = useState(false);
  if (!ready) return null;
  const { hunt } = extras;
  return (
    <>
      <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("hunt.text")}</Text>
      {hunt && !preparing ? <HuntClues key={hunt.id} hunt={hunt} /> : null}
      {preparing ? <PrepareHunt onDone={() => setPreparing(false)} /> : null}
      {!preparing && (!hunt || hunt.foundOn) ? <VillageButton testID="hunt-prepare" icon="edit" label={t(hunt ? "hunt.new" : "hunt.prepare")} onPress={() => requireParent(() => setPreparing(true))} /> : null}
    </>
  );
}

function HuntClues({ hunt }: { hunt: Hunt }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale } = useI18n();
  const { apply } = useExtras();
  const { requireParent } = useParentGate();
  const today = localDateKey(useCurrentDayTimestamp());
  const moments = useBrushingMoments(hunt.startedOn);
  const [places, setPlaces] = useState(false);
  const earned = cluesEarned(hunt, moments);
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const change = (update: (current: Hunt) => Hunt | null) =>
    runAction(apply((previous) => (previous.hunt?.id === hunt.id ? { ...previous, hunt: update(previous.hunt) } : previous)));
  const stop = () => requireParent(() => confirmDestructive({
    title: t("hunt.removeTitle"),
    message: t("hunt.removeText"),
    cancelLabel: t("common.cancel"),
    confirmLabel: t("common.delete"),
    onConfirm: () => change(() => null),
  }));
  return (
    <>
      <CelebrationBurst active={hunt.foundOn !== null} />
      {hunt.clues.slice(0, hunt.opened).map((clue, index) => {
        const text = clueText(clue, locale);
        return (
          <View key={index} testID={`hunt-clue-${index + 1}`}><VillageCard>
            <Text accessibilityRole="header" style={title}>🔎 {t("hunt.clue", { number: index + 1, total: hunt.clues.length })}</Text>
            <Text style={body}>{text}</Text>
            <VillageButton secondary icon="volume-up" label={t("quiz.listen")} accessibilityLabel={`${t("quiz.listen")}: ${t("hunt.clue", { number: index + 1, total: hunt.clues.length })}`} onPress={() => speak(text, locale)} />
          </VillageCard></View>
        );
      })}
      {earned > hunt.opened ? (
        <VillageButton testID="hunt-open" icon="mail" label={t("hunt.open")} onPress={() => change((current) => ({ ...current, opened: Math.min(earned, current.opened + 1) }))} />
      ) : hunt.opened < hunt.clues.length ? (
        <VillageCard><Text testID="hunt-waiting" style={body}>🔒 {t("hunt.waiting")}</Text></VillageCard>
      ) : hunt.foundOn ? (
        <VillageCard><Text testID="hunt-found" accessibilityLiveRegion="polite" style={title}>🎁 {t("hunt.foundText")}</Text></VillageCard>
      ) : <VillageButton testID="hunt-treasure" icon="emoji-events" label={t("hunt.found")} onPress={() => change((current) => ({ ...current, foundOn: today }))} />}
      {places ? (
        <VillageCard>
          <Text accessibilityRole="header" style={title}>{t("hunt.places")}</Text>
          {hunt.clues.map((clue, index) => <Text key={index} testID="hunt-place" style={body}>{index + 1}. {clueWhere(clue, locale)}</Text>)}
          <VillageButton testID="hunt-places-hide" secondary icon="visibility-off" label={t("hunt.placesHide")} onPress={() => setPlaces(false)} />
        </VillageCard>
      ) : hunt.foundOn ? null : <VillageButton testID="hunt-places" secondary icon="visibility" label={t("hunt.placesShow")} onPress={() => requireParent(() => setPlaces(true))} />}
      <VillageButton testID="hunt-remove" secondary icon="delete-outline" label={t("hunt.remove")} onPress={stop} />
    </>
  );
}

function PrepareHunt({ onDone }: { onDone: () => void }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale } = useI18n();
  const { extras, apply } = useExtras();
  const today = localDateKey(useCurrentDayTimestamp());
  const moments = useBrushingMoments(today);
  const [clues, setClues] = useState<HuntClue[]>(() => huntPlaces(4).map((place) => ({ place })));
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  const set = (index: number, clue: HuntClue) => setClues((current) => current.map((item, position) => (position === index ? clue : item)));
  const resize = (steps: HuntSteps) => setClues((current) => {
    const next = current.slice(0, steps);
    while (next.length < steps) next.push({ place: nextPlace(next, undefined) });
    return next;
  });
  const start = () => {
    const hunt: Hunt = { id: newNoteId(), startedOn: today, before: alreadyDone(today, moments, extras), clues: clues.map((clue) => (clue.place ? clue : { text: clue.text.trim() })), opened: 0, foundOn: null };
    runAction(apply((previous) => ({ ...previous, hunt })).then(onDone));
  };
  return (
    <View testID="hunt-preparing" style={styles.stack}>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("hunt.steps")}</Text>
        <ChoiceChips<HuntSteps> label={t("hunt.steps")} testIDPrefix="hunt-steps" value={clues.length as HuntSteps} onChange={resize} options={HUNT_STEPS.map((value) => ({ value, label: String(value) }))} />
        <Text testID="hunt-days" style={small}>{t("hunt.days", { count: Math.ceil(clues.length / 2) })}</Text>
        <Text style={body}>{t("hunt.tip")}</Text>
        <Text style={body}>{t("hunt.safety")}</Text>
      </VillageCard>
      {clues.map((clue, index) => {
        const name = index === clues.length - 1 ? t("hunt.treasure") : t("hunt.stop", { number: index + 1 });
        return (
          <View key={index} testID={`hunt-stop-${index + 1}`}><VillageCard>
            <Text accessibilityRole="header" style={title}>{index === clues.length - 1 ? "🎁" : "📍"} {name}</Text>
            {clue.place ? (
              <>
                <Text style={[body, styles.strong]}>{HUNT_TEXTS[locale][clue.place].where}</Text>
                <Text style={small}>💬 {HUNT_TEXTS[locale][clue.place].riddle}</Text>
              </>
            ) : (
              <TextInput
                testID={`hunt-text-${index + 1}`}
                accessibilityLabel={`${name}: ${t("hunt.ownClue")}`}
                placeholder={t("hunt.ownClue")}
                placeholderTextColor={colors.muted}
                value={clue.text}
                onChangeText={(text) => set(index, { text })}
                maxLength={MAX_CLUE_TEXT}
                multiline
                style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
              />
            )}
            <View style={villageStyles.row}>
              <VillageButton testID={`hunt-another-${index + 1}`} secondary icon="shuffle" label={t(clue.place ? "hunt.another" : "hunt.readyPlace")} accessibilityLabel={`${name}: ${t(clue.place ? "hunt.another" : "hunt.readyPlace")}`} onPress={() => set(index, { place: nextPlace(clues, clue.place) })} />
              {clue.place ? <VillageButton testID={`hunt-write-${index + 1}`} secondary icon="edit" label={t("hunt.write")} accessibilityLabel={`${name}: ${t("hunt.write")}`} onPress={() => set(index, { text: "" })} /> : null}
            </View>
          </VillageCard></View>
        );
      })}
      <VillageButton testID="hunt-start" icon="flag" label={t("hunt.start")} disabled={clues.some((clue) => !clue.place && !clue.text.trim())} onPress={start} />
      <VillageButton testID="hunt-cancel" secondary icon="close" label={t("common.cancel")} onPress={onDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 16 },
  strong: { fontWeight: "800" },
  input: { minHeight: 72, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, textAlignVertical: "top" },
});
