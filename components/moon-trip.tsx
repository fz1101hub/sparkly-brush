import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";

import { TextInput } from "@/components/app-text-input";
import { BrushlingAvatar } from "@/components/brushling-avatar";
import { CelebrationBurst } from "@/components/celebration-burst";
import { DesignText as Text } from "@/components/design-text";
import { DirectionView } from "@/components/direction-view";
import { DraftInput } from "@/components/draft-input";
import { NumberedSteps } from "@/components/numbered-steps";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrushling } from "@/contexts/brushling-context";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { useFamilyRecord } from "@/hooks/use-family-record";
import { getBrushling, getEvolutionIndex } from "@/lib/brushlings";
import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { newNoteId } from "@/lib/dental-notes";
import { confirmDestructive } from "@/lib/dialogs";
import { moonSkySvg } from "@/lib/moon-art";
import {
  boardTrip, cleanCrewName, daysWith, fuelOf, kmOf, leaveTrip, MAX_CREW_NAME, MAX_CREWS, MOON_GOALS, MOON_KM, MOON_TEXTS, moonCode, moonTripRecord, nextStop, readMoonMessage, stopsReached,
  withMessage, withOwnCrew, type MoonGoal, type MoonLanding, type MoonMessage, type MoonTrip as Trip, type MoonTrips,
} from "@/lib/moon-trip";
import { speak, stopSpeaking } from "@/lib/speech";

/** Two families, or a class. */
const EXAMPLE_CHILDREN = [3, 20] as const;

/** «Fino alla Luna insieme»: prepare a rocket or get on someone's, and follow it to the Moon. */
export function MoonTrip() {
  const data = useFamilyRecord(moonTripRecord);
  useFocusEffect(useCallback(() => stopSpeaking, []));
  if (!data) return null;
  return data.trip ? <Flight data={data} trip={data.trip} /> : <LaunchPad data={data} />;
}

function useOwnCreature() {
  const { selected, stats: { level } } = useBrushling();
  return { creature: selected.id, stage: getEvolutionIndex(selected, level) };
}

/** The name of the crew, how long the trip is; or the message of who has already left. */
function LaunchPad({ data }: { data: MoonTrips }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { requireParent } = useParentGate();
  const own = useOwnCreature();
  const today = localDateKey(useCurrentDayTimestamp());
  // After a landing the crew is already known.
  const [name, setName] = useState(data.landings[data.landings.length - 1]?.crews[0] ?? "");
  const [goal, setGoal] = useState<MoonGoal>(240);
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  const ready = Boolean(cleanCrewName(name));
  const board = (start: Parameters<typeof boardTrip>[2]) => requireParent(() => runAction(moonTripRecord.change((previous) => boardTrip(previous, { name, ...own }, start, newNoteId(), today))));
  return (
    <>
      <Text style={body}>{t("moon.text")}</Text>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("moon.crewName")}</Text>
        <TextInput
          testID="moon-name"
          accessibilityLabel={t("moon.crewName")}
          placeholder={t("moon.crewExample")}
          placeholderTextColor={colors.muted}
          value={name}
          onChangeText={setName}
          maxLength={MAX_CREW_NAME}
          style={[styles.line, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
        />
        <Text style={small}>{t("moon.crewHint")}</Text>
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("moon.prepare")}</Text>
        <ChoiceChips<MoonGoal> label={t("moon.prepare")} testIDPrefix="moon-goal" value={goal} onChange={setGoal} options={MOON_GOALS.map((value) => ({ value, label: t("moon.minutes", { count: value }) }))} />
        <Text testID="moon-days" style={small}>{t("moon.days", { children: EXAMPLE_CHILDREN[0], days: daysWith(goal, EXAMPLE_CHILDREN[0]), many: EXAMPLE_CHILDREN[1], fewer: daysWith(goal, EXAMPLE_CHILDREN[1]) })}</Text>
        <VillageButton testID="moon-start" icon="rocket-launch" label={t("moon.start")} disabled={!ready} onPress={() => board({ goal, id: newNoteId() })} />
      </VillageCard>
      <Receive data={data} named={ready} onBoard={(message) => board({ invited: message })} />
      <Landings landings={data.landings} />
      <Text style={small}>{t("moon.note")}</Text>
    </>
  );
}

function Flight({ data, trip }: { data: MoonTrips; trip: Trip }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale, formatNumber, formatDate } = useI18n();
  const { requireParent } = useParentGate();
  const own = useOwnCreature();
  const today = localDateKey(useCurrentDayTimestamp());
  const [shown, setShown] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [width, setWidth] = useState(0);
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  const texts = MOON_TEXTS[locale];
  const km = kmOf(trip);
  const landed = trip.landedOn !== null;
  const reached = [...stopsReached(trip)].reverse();
  const next = nextStop(trip);
  const mine = trip.crews[0];
  const distance = t("moon.km", { km: formatNumber(km), total: formatNumber(MOON_KM) });
  const send = async () => {
    const { trip: latest } = await moonTripRecord.change((previous) => withOwnCrew(previous, own));
    if (!latest) return;
    const text = [
      t(latest.landedOn ? "moon.messageLanded" : "moon.messageTitle", { name: latest.crews[0].name, km: formatNumber(kmOf(latest)), total: formatNumber(MOON_KM) }),
      "",
      t("moon.messageHow"),
      moonCode(latest),
    ].join("\n");
    try {
      await Share.share({ message: text });
    } catch {
      // No share window here (some browsers): the message is shown, to be copied by hand.
      setShown(text);
    }
  };
  const board = (message: MoonMessage) => requireParent(() => {
    const go = () => runAction(moonTripRecord.change((previous) => boardTrip(leaveTrip(previous), { name: mine.name, ...own }, { invited: message }, newNoteId(), today)));
    if (landed) return go();
    confirmDestructive({ title: t("moon.change"), message: t("moon.changeText"), cancelLabel: t("common.cancel"), confirmLabel: t("moon.change"), onConfirm: go });
  });
  const leave = () => requireParent(() => {
    const go = () => runAction(moonTripRecord.change(leaveTrip));
    if (landed) return go();
    confirmDestructive({ title: t("moon.leave"), message: t("moon.leaveText"), cancelLabel: t("common.cancel"), confirmLabel: t("moon.leave"), onConfirm: go });
  });
  return (
    <>
      <CelebrationBurst active={landed} />
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={distance} testID="moon-sky" style={styles.sky}>
        {width ? <DirectionView direction="ltr" accessible={false}><SvgXml xml={moonSkySvg(km / MOON_KM, landed)} width={width} height={width * 0.75} /></DirectionView> : null}
      </View>
      <Text testID="moon-km" accessibilityLiveRegion="polite" style={title}>{landed ? `🌕 ${t("moon.landed")}` : distance}</Text>
      {landed ? <Text style={body}>{t("moon.landedText")}</Text> : (
        <Text testID="moon-next" style={body}>{fuelOf(trip) ? next ? t("moon.next", { km: formatNumber(next.km) }) : null : t("moon.waiting")}</Text>
      )}
      {landed ? <VillageButton testID="moon-again" icon="rocket-launch" label={t("moon.again")} onPress={leave} /> : null}
      {reached.length ? (
        <VillageCard>
          <Text accessibilityRole="header" style={title}>{t("moon.log")}</Text>
          {reached.map((stop, index) => (
            <View key={stop.id} testID={`moon-stop-${stop.id}`} style={styles.stop}>
              <Text style={[body, styles.strong]}>{stop.emoji} {texts[stop.id].title}{stop.km ? ` · ${t("moon.at", { km: formatNumber(stop.km) })}` : ""}</Text>
              <Text style={body}>{texts[stop.id].text}</Text>
              {index === 0 ? <VillageButton testID="moon-listen" secondary icon="volume-up" label={t("quiz.listen")} accessibilityLabel={`${t("quiz.listen")}: ${texts[stop.id].title}`} onPress={() => speak(`${texts[stop.id].title}. ${texts[stop.id].text}`, locale)} /> : null}
            </View>
          ))}
        </VillageCard>
      ) : null}
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("moon.crews")}</Text>
        {trip.crews.map((crew, index) => (
          <View key={crew.id} testID="moon-crew" style={styles.crew}>
            <BrushlingAvatar creature={getBrushling(crew.creature)} stageIndex={crew.stage} size={64} showLevelBadge={false} customName={crew.name} />
            <View style={styles.copy}>
              <Text style={[body, styles.strong]}>{crew.name}</Text>
              <Text style={small}>{index ? t("moon.latest", { date: formatDate(parseLocalDateKey(crew.updatedOn), { day: "numeric", month: "long" }) }) : t("moon.you")}</Text>
            </View>
          </View>
        ))}
        {trip.crews.length === 1 ? <Text testID="moon-alone" style={body}>{t("moon.alone")}</Text> : null}
        {renaming ? (
          <DraftInput
            testID="moon-rename-input"
            accessibilityLabel={t("moon.crewName")}
            value={mine.name}
            maxLength={MAX_CREW_NAME}
            onSave={(name) => runAction(moonTripRecord.change((previous) => withOwnCrew(previous, { name })))}
            style={[styles.line, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
          />
        ) : <VillageButton testID="moon-rename" secondary icon="edit" label={t("moon.rename")} onPress={() => requireParent(() => setRenaming(true))} />}
        <Text style={small}>{t("moon.together")}</Text>
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("moon.send")}</Text>
        <Text style={body}>{t(landed ? "moon.sendLanded" : "moon.sendText", { max: MAX_CREWS })}</Text>
        <VillageButton testID="moon-send" icon="share" label={t("moon.sendButton")} onPress={() => requireParent(() => runAction(send()))} />
        {shown ? <Text testID="moon-message" selectable style={small}>{shown}</Text> : null}
      </VillageCard>
      <Receive data={data} named onBoard={board} onFuel={(message) => moonTripRecord.change((previous) => withMessage(previous, message, today))} />
      <Landings landings={data.landings} />
      {landed ? null : <VillageButton testID="moon-leave" secondary icon="close" label={t("moon.leave")} onPress={leave} />}
      <Text style={small}>{t("moon.note")}</Text>
    </>
  );
}

/** The place to paste another family's message: fuel for this rocket, or an invitation to another. */
function Receive({ data, named, onBoard, onFuel }: { data: MoonTrips; named: boolean; onBoard: (message: MoonMessage) => void; onFuel?: (message: MoonMessage) => Promise<unknown> }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatNumber } = useI18n();
  const { requireParent } = useParentGate();
  const today = localDateKey(useCurrentDayTimestamp());
  const [message, setMessage] = useState("");
  const [thanks, setThanks] = useState<string | null>(null);
  const body = [villageStyles.body, { color: colors.foreground }];
  const read = message.trim() ? readMoonMessage(message, data, today) : null;
  const news = read && "kind" in read && read.kind === "fuel"
    ? [...(read.joined.length ? [t("moon.joined", { names: read.joined.join(", ") })] : []), ...(read.km ? [t("moon.gain", { km: formatNumber(read.km) })] : [])].join(" ")
    : "";
  return (
    <VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("moon.receive")}</Text>
      <NumberedSteps testID="moon-steps" steps={[t("dayShare.step.1"), t("dayShare.step.2")]} />
      <TextInput
        testID="moon-input"
        accessibilityLabel={t("dayShare.input")}
        placeholder={t("dayShare.input")}
        placeholderTextColor={colors.muted}
        value={message}
        onChangeText={(text) => {
          setThanks(null);
          setMessage(text);
        }}
        multiline
        autoCapitalize="none"
        autoCorrect={false}
        style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
      />
      {thanks ? <Text testID="moon-thanks" accessibilityLiveRegion="polite" style={[body, styles.strong]}>🚀 {thanks}</Text> : null}
      {read && "problem" in read ? (
        <Text testID="moon-problem" accessibilityLiveRegion="polite" style={[villageStyles.body, { color: colors.error }]}>
          {read.problem === "broken" ? t("dayShare.problem.broken") : t(`moon.problem.${read.problem}`, { max: MAX_CREWS })}
        </Text>
      ) : null}
      {read && "kind" in read && read.kind === "fuel" && onFuel ? (
        <>
          <Text testID="moon-news" accessibilityLiveRegion="polite" style={body}>{news}</Text>
          <VillageButton testID="moon-load" icon="local-gas-station" label={t("moon.load")} onPress={() => requireParent(() => runAction(onFuel(read.message).then(() => {
            setThanks(t("moon.loaded"));
            setMessage("");
          })))} />
        </>
      ) : null}
      {read && "kind" in read && read.kind === "invite" ? (
        <>
          <Text testID="moon-invite" accessibilityLiveRegion="polite" style={body}>{t("moon.invite", { names: read.message.crews.map((crew) => crew.name).join(", ") })}</Text>
          {named ? null : <Text testID="moon-unnamed" style={body}>{t("moon.nameFirst")}</Text>}
          <VillageButton testID="moon-board" icon="rocket-launch" label={t(data.trip ? "moon.change" : "moon.board")} disabled={!named} onPress={() => onBoard(read.message)} />
        </>
      ) : null}
    </VillageCard>
  );
}

/** A stone for every Moon reached, with who was on the rocket. */
function Landings({ landings }: { landings: readonly MoonLanding[] }) {
  const colors = useColors();
  const { t, formatDate } = useI18n();
  if (!landings.length) return null;
  return (
    <VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("moon.stones", { count: landings.length })}</Text>
      {[...landings].reverse().map((landing) => (
        <Text key={landing.id} testID="moon-stone" style={[villageStyles.body, { color: colors.foreground }]}>🌑 {formatDate(parseLocalDateKey(landing.day), { day: "numeric", month: "long", year: "numeric" })} · {landing.crews.join(", ")}</Text>
      ))}
    </VillageCard>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: "800" },
  sky: { borderRadius: 22, overflow: "hidden", minHeight: 120, backgroundColor: "#161B4B" },
  stop: { gap: 4 },
  crew: { flexDirection: "row", alignItems: "center", gap: 12 },
  copy: { flex: 1 },
  line: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, fontSize: 16 },
  input: { minHeight: 96, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, textAlignVertical: "top" },
});
