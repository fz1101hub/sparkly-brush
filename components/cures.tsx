import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import MaterialIcons from "@/components/app-icon";
import { TextInput } from "@/components/app-text-input";
import { DateField, TimeField } from "@/components/date-time-field";
import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { CURE_DAYS, CURE_TIMES, cureEnd, cureTotal, dosesOn, isCureOn, MAX_CURE_NAME, MAX_CURES, toggleDose, type Cure } from "@/lib/cure";
import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { cleanLine, newNoteId } from "@/lib/dental-notes";
import { confirmDestructive } from "@/lib/dialogs";
import { requestNotifications } from "@/lib/reminder-platform";

type TimesCount = 1 | 2 | 3 | 4;

/** What the dentist prescribed for a few days, with its times: the app counts and reminds, nothing else. */
export function CureEditor() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { extras, apply, ready } = useExtras();
  const today = localDateKey(useCurrentDayTimestamp());
  const [what, setWhat] = useState("");
  const [count, setCount] = useState<TimesCount>(2);
  const [times, setTimes] = useState<readonly string[]>(CURE_TIMES[2]);
  const [days, setDays] = useState<number>(7);
  const [start, setStart] = useState<string | null>(null);
  const [quiet, setQuiet] = useState(false);
  if (!ready) return null;
  const clean = cleanLine(what, MAX_CURE_NAME);
  const twice = new Set(times).size < times.length;
  const date = (day: string) => formatDate(parseLocalDateKey(day), { day: "numeric", month: "long" });
  const add = () => {
    const cure: Cure = { id: newNoteId(), what: clean, times: [...times].sort(), start: start ?? today, days, done: [] };
    runAction(apply((previous) => ({ ...previous, cures: [...previous.cures, cure] })).then(() => {
      setWhat("");
      setStart(null);
      return requestNotifications(t("reminders.channel.normal")).then((allowed) => setQuiet(!allowed));
    }));
  };
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  return (
    <>
      <Text style={body}>{t("cure.text")}</Text>
      {[...extras.cures].reverse().map((cure) => (
        <View key={cure.id} testID={`cure-${cure.id}`}><VillageCard>
          <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{cure.what}</Text>
          <Text style={small}>{t("cure.period", { from: date(cure.start), to: date(cureEnd(cure)) })} · {cure.times.join(" · ")}</Text>
          <Text testID="cure-count" style={body}>{t("cure.count", { done: cure.done.length, total: cureTotal(cure) })}</Text>
          {isCureOn(cure, today) ? <CureDoses cure={cure} day={today} /> : null}
          {today > cureEnd(cure) ? <Text testID="cure-over" style={[body, styles.strong]}>{t("cure.over")}</Text> : null}
          <VillageButton
            testID="cure-remove"
            secondary
            icon="delete-outline"
            label={t("cure.remove")}
            onPress={() => confirmDestructive({
              title: t("cure.removeTitle", { what: cure.what }),
              message: t("cure.removeText"),
              cancelLabel: t("common.cancel"),
              confirmLabel: t("cure.remove"),
              onConfirm: () => runAction(apply((previous) => ({ ...previous, cures: previous.cures.filter((item) => item.id !== cure.id) }))),
            })}
          />
        </VillageCard></View>
      ))}
      {quiet ? <Text testID="cure-no-notifications" accessibilityLiveRegion="polite" style={[villageStyles.small, { color: colors.error }]}>{t("reminderSettings.permissionOff")}</Text> : null}
      {extras.cures.length >= MAX_CURES ? <Text style={small}>{t("cure.full")}</Text> : (
        <VillageCard>
          <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("cure.new")}</Text>
          <TextInput
            testID="cure-what"
            accessibilityLabel={t("cure.what")}
            placeholder={t("cure.what")}
            placeholderTextColor={colors.muted}
            value={what}
            onChangeText={setWhat}
            maxLength={MAX_CURE_NAME}
            style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
          />
          <Text style={[body, styles.strong]}>{t("cure.times")}</Text>
          <ChoiceChips<TimesCount>
            label={t("cure.times")}
            testIDPrefix="cure-times"
            value={count}
            onChange={(next) => {
              setCount(next);
              setTimes(CURE_TIMES[next]);
            }}
            options={([1, 2, 3, 4] as const).map((value) => ({ value, label: String(value) }))}
          />
          <View style={villageStyles.row}>
            {times.map((time, index) => (
              <TimeField key={index} testID={`cure-time-${index}`} label={t("cure.time", { number: index + 1 })} value={time} onChange={(next) => setTimes(times.map((item, place) => (place === index ? next : item)))} />
            ))}
          </View>
          {twice ? <Text style={[villageStyles.small, { color: colors.error }]}>{t("cure.sameTime")}</Text> : null}
          <Text style={[body, styles.strong]}>{t("cure.days")}</Text>
          <ChoiceChips<number> label={t("cure.days")} testIDPrefix="cure-days" value={days} onChange={setDays} options={CURE_DAYS.map((value) => ({ value, label: String(value) }))} />
          <Text style={[body, styles.strong]}>{t("cure.start")}</Text>
          <DateField testID="cure-start" label={t("cure.start")} value={start ?? today} min={today} onChange={setStart} />
          <VillageButton testID="cure-add" icon="add" label={t("cure.add")} disabled={!clean || twice} onPress={add} />
        </VillageCard>
      )}
      <Text style={small}>{t("cure.note")}</Text>
    </>
  );
}

/** The times of one day, each ticked by a grown-up. */
function CureDoses({ cure, day, ink }: { cure: Cure; day: string; ink?: string }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { apply } = useExtras();
  const { requireParent } = useParentGate();
  const color = ink ?? colors.foreground;
  return (
    <View style={styles.doses}>
      {dosesOn(cure, day).map((dose) => (
        <Pressable
          key={dose.key}
          testID={`cure-dose-${dose.time}`}
          accessibilityRole="checkbox"
          accessibilityLabel={t("cure.dose", { what: cure.what, time: dose.time })}
          accessibilityState={{ checked: dose.done }}
          aria-checked={dose.done}
          onPress={() => requireParent(() => runAction(apply((previous) => ({ ...previous, cures: toggleDose(previous.cures, cure.id, dose.key) }))))}
          style={({ pressed }) => [styles.dose, { borderColor: color }, pressed && styles.pressed]}
        >
          <MaterialIcons accessible={false} name={dose.done ? "check-box" : "check-box-outline-blank"} size={22} color={color} />
          <Text style={[styles.time, { color }]}>{dose.time}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** On Today, only in the days of a cure: what to give and at what time. */
export function CureToday({ ink }: { ink: string }) {
  const { extras } = useExtras();
  const today = localDateKey(useCurrentDayTimestamp());
  const cures = extras.cures.filter((cure) => isCureOn(cure, today));
  if (!cures.length) return null;
  return (
    <View testID="home-cure" style={styles.home}>
      {cures.map((cure) => (
        <View key={cure.id} style={styles.home}>
          <Text style={[styles.time, styles.center, { color: ink }]}>{cure.what}</Text>
          <CureDoses cure={cure} day={today} ink={ink} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: "800" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  doses: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  dose: { minHeight: 44, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6 },
  time: { fontSize: 15, lineHeight: 21, fontWeight: "800" },
  center: { textAlign: "center" },
  home: { gap: 4, alignItems: "center" },
  pressed: { opacity: 0.8 },
});
