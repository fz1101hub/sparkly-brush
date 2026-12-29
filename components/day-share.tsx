import { useState } from "react";
import { Share, StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { NumberedSteps } from "@/components/numbered-steps";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrush } from "@/contexts/brush-context";
import { useExtras } from "@/contexts/extras-context";
import { useFamily } from "@/contexts/family-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import type { BrushSession } from "@/lib/brush-types";
import { dayCode, readDayMessage, sessionsOfDay, type SharedDay } from "@/lib/day-share";
import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { offlineBrushing, offlineKnown } from "@/lib/offline-brushing";

/** Today's brushings in a message for the other parent, and the place to paste theirs. */
export function DayShare() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { active } = useFamily();
  const brush = useBrush();
  const { extras, apply, ready } = useExtras();
  const now = useMinuteClock();
  const today = localDateKey(now);
  const [message, setMessage] = useState("");
  const [shown, setShown] = useState<string | null>(null);
  const [added, setAdded] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  if (!ready) return null;

  const sessions = sessionsOfDay(brush.realHistory, today);
  const offline = extras.offlineToday?.day === today ? extras.offlineToday : { morning: false, evening: false };
  const line = (session: BrushSession) => t(session.completed ? "dayShare.session" : "dayShare.sessionShort", {
    time: formatDate(session.startedAt, { hour: "2-digit", minute: "2-digit" }),
    seconds: Math.round(session.durationSeconds),
  });
  const linesOf = (day: Pick<SharedDay, "sessions" | "offline">) => [
    ...day.sessions.map(line),
    ...(day.offline.morning ? [t("dayShare.offlineMorning")] : []),
    ...(day.offline.evening ? [t("dayShare.offlineEvening")] : []),
  ];
  const mine = linesOf({ sessions, offline });
  const send = async () => {
    const code = dayCode({ name: active.name, day: today, sessions, offline });
    const text = [t("dayShare.messageTitle", { name: active.name, date: formatDate(now, { day: "numeric", month: "long" }) }), ...mine, "", t("dayShare.messageHow"), code].join("\n");
    try {
      await Share.share({ message: text });
    } catch {
      // No share window here (some browsers): the message is shown, to be copied by hand.
      setShown(text);
    }
  };

  const read = message.trim() ? readDayMessage(message, now) : null;
  const received = read && "shared" in read ? read.shared : null;
  const otherChild = received !== null && received.name.toLocaleLowerCase() !== active.name.trim().toLocaleLowerCase();
  const accept = async (day: SharedDay) => {
    setBusy(true);
    try {
      const count = await brush.addFromOtherPhone(day.sessions);
      const moments = (["morning", "evening"] as const).filter((moment) => day.offline[moment] && !offlineKnown(extras, day.day, moment));
      if (moments.length) await apply((previous) => moments.reduce((record, moment) => offlineBrushing(record, day.day, moment), previous));
      setAdded(count + moments.length);
      setMessage("");
    } finally {
      setBusy(false);
    }
  };

  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  return (
    <>
      <Text style={body}>{t("dayShare.text")}</Text>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("dayShare.send", { name: active.name })}</Text>
        {mine.length ? mine.map((text, index) => <Text key={index} testID="day-share-line" style={body}>{text}</Text>) : <Text testID="day-share-empty" style={small}>{t("dayShare.empty")}</Text>}
        <VillageButton testID="day-share-send" icon="share" label={t("dayShare.sendButton")} disabled={!mine.length || brush.demoMode} onPress={() => runAction(send())} />
        {shown ? <Text testID="day-share-message" selectable style={small}>{shown}</Text> : null}
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("dayShare.receive")}</Text>
        <NumberedSteps testID="day-share-steps" steps={[t("dayShare.step.1"), t("dayShare.step.2")]} />
        <TextInput
          testID="day-share-input"
          accessibilityLabel={t("dayShare.input")}
          placeholder={t("dayShare.input")}
          placeholderTextColor={colors.muted}
          value={message}
          onChangeText={(text) => {
            setAdded(null);
            setMessage(text);
          }}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
        />
        {read && "problem" in read ? <Text testID="day-share-problem" accessibilityLiveRegion="polite" style={[villageStyles.body, { color: colors.error }]}>{t(`dayShare.problem.${read.problem}`)}</Text> : null}
        {received ? (
          <View testID="day-share-preview" accessibilityLiveRegion="polite" style={styles.preview}>
            <Text style={[body, styles.strong]}>{received.name} · {formatDate(parseLocalDateKey(received.day), { weekday: "long", day: "numeric", month: "long" })}</Text>
            {linesOf(received).map((text, index) => <Text key={index} style={body}>{text}</Text>)}
            {otherChild ? <Text testID="day-share-other-child" style={[villageStyles.body, { color: colors.error }]}>{t("dayShare.otherChild", { other: received.name, name: active.name })}</Text> : null}
            <VillageButton testID="day-share-add" icon="add" label={t("dayShare.add", { name: active.name })} disabled={busy || brush.demoMode} onPress={() => runAction(accept(received))} />
          </View>
        ) : null}
        {added === null ? null : <Text testID="day-share-added" accessibilityLiveRegion="polite" style={[body, styles.strong]}>{added ? t("dayShare.added", { count: added }) : t("dayShare.nothingNew")}</Text>}
      </VillageCard>
      {brush.demoMode ? <Text style={small}>{t("dayShare.demo")}</Text> : null}
      <Text style={small}>{t("dayShare.note")}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: "800" },
  preview: { gap: 8 },
  input: { minHeight: 96, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, textAlignVertical: "top" },
});
