import { DirectionView } from "@/components/direction-view";
import MaterialIcons from "@/components/app-icon";
import { getCalendars } from "expo-localization";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { addMonths, dayAllowed, minuteChoices, monthAllowed, monthOf, monthWeeks, type CalendarMonth, type DayLimits } from "@/lib/calendar";
import { localDateKey } from "@/lib/day-progress";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

/** The first day of the week of this phone (1 Sunday … 7 Saturday there, from 0 here); Monday if unknown. */
function firstWeekday(): number {
  return ((getCalendars()[0]?.firstWeekday ?? 2) + 6) % 7;
}

const atNoon = (key: string) => new Date(`${key}T12:00:00`).getTime();

function FieldButton({ testID, label, value, empty, icon, disabled, compact, onPress }: {
  testID: string;
  label: string;
  value: string;
  empty: boolean;
  icon: IconName;
  disabled?: boolean;
  compact?: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.field,
        compact ? null : styles.wide,
        { borderColor: colors.border, backgroundColor: colors.background },
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <MaterialIcons accessible={false} name={icon} size={22} color={colors.primary} />
      <Text style={[styles.value, { color: empty ? colors.muted : colors.foreground }]}>{value}</Text>
    </Pressable>
  );
}

function Sheet({ testID, title, onClose, children }: { testID: string; title: string; onClose: () => void; children: ReactNode }) {
  const colors = useColors();
  const { t } = useI18n();
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose} statusBarTranslucent>
      <View testID={testID} role="dialog" accessibilityViewIsModal={Platform.OS !== "web"} accessibilityLabel={title} style={styles.backdrop}>
        <ScrollView contentContainerStyle={styles.center}>
          <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>{title}</Text>
            {children}
            <VillageButton testID={`${testID}-cancel`} secondary label={t("common.cancel")} onPress={onClose} />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

function Arrow({ testID, label, icon, disabled, onPress }: { testID: string; label: string; icon: IconName; disabled: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.arrow, disabled && styles.disabled, pressed && styles.pressed]}
    >
      <MaterialIcons accessible={false} name={icon} size={26} color={colors.foreground} />
    </Pressable>
  );
}

function Calendar({ title, value, limits, onChoose, onClose }: {
  title: string;
  value: string;
  limits: DayLimits;
  onChoose: (day: string) => void;
  onClose: () => void;
}) {
  const colors = useColors();
  const { t, formatDate, formatNumber } = useI18n();
  const today = localDateKey(useCurrentDayTimestamp());
  const start = value || (limits.min && limits.min > today ? limits.min : limits.max && limits.max < today ? limits.max : today);
  const [shown, setShown] = useState<CalendarMonth>(() => monthOf(start));
  const [first] = useState(firstWeekday);
  // Any week with every day in it: 2 January 2028 is a Sunday.
  const weekdays = Array.from({ length: 7 }, (_, index) => new Date(2028, 0, 2 + first + index, 12).getTime());
  const move = (months: number) => setShown((current) => addMonths(current, months));
  const arrow = (testID: string, label: string, icon: IconName, months: number) => (
    <Arrow testID={testID} label={label} icon={icon} disabled={!monthAllowed(addMonths(shown, months), limits)} onPress={() => move(months)} />
  );
  return (
    <Sheet testID="date-picker" title={title} onClose={onClose}>
      <View style={styles.monthRow}>
        {arrow("date-previous-year", t("datePicker.previousYear"), "keyboard-double-arrow-left", -12)}
        {arrow("date-previous-month", t("datePicker.previousMonth"), "chevron-left", -1)}
        <Text testID="date-month" accessibilityLiveRegion="polite" style={[styles.month, { color: colors.foreground }]}>
          {formatDate(new Date(shown.year, shown.month, 15, 12), { month: "long", year: "numeric" })}
        </Text>
        {arrow("date-next-month", t("datePicker.nextMonth"), "chevron-right", 1)}
        {arrow("date-next-year", t("datePicker.nextYear"), "keyboard-double-arrow-right", 12)}
      </View>
      <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={styles.week}>
        {weekdays.map((day) => (
          <Text key={day} style={[styles.weekday, { color: colors.muted }]}>{formatDate(day, { weekday: "narrow" })}</Text>
        ))}
      </View>
      {monthWeeks(shown, first).map((week, index) => (
        <View key={index} style={styles.week}>
          {week.map((day, column) => {
            if (!day) return <View key={`empty-${column}`} style={styles.noDay} />;
            const chosen = day === value;
            const allowed = dayAllowed(day, limits);
            return (
              <Pressable
                key={day}
                testID={`date-${day}`}
                accessibilityRole="button"
                accessibilityLabel={`${formatDate(atNoon(day), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${day === today ? `, ${t("datePicker.today")}` : ""}`}
                accessibilityState={{ selected: chosen, disabled: !allowed }}
                disabled={!allowed}
                onPress={() => onChoose(day)}
                style={({ pressed }) => [
                  styles.day,
                  { borderColor: day === today ? colors.primary : "transparent", backgroundColor: chosen ? colors.primary : "transparent" },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.dayText, { color: chosen ? colors.primaryText : allowed ? colors.foreground : colors.muted }, !allowed && styles.off]}>
                  {formatNumber(Number(day.slice(8)))}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </Sheet>
  );
}

/** A day chosen on a calendar instead of being typed; `value` is a YYYY-MM-DD key or "". */
export function DateField({ testID, label, value, onChange, min, max, disabled }: {
  testID: string;
  label: string;
  value: string;
  onChange: (day: string) => void;
  disabled?: boolean;
} & DayLimits) {
  const { t, formatDate } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <FieldButton
        testID={testID}
        label={label}
        icon="calendar-month"
        empty={!value}
        value={value ? formatDate(atNoon(value), { day: "numeric", month: "long", year: "numeric" }) : t("datePicker.choose")}
        disabled={disabled}
        onPress={() => setOpen(true)}
      />
      {open ? (
        <Calendar
          title={label}
          value={value}
          limits={{ min, max }}
          onClose={() => setOpen(false)}
          onChoose={(day) => {
            setOpen(false);
            onChange(day);
          }}
        />
      ) : null}
    </>
  );
}

const twoDigits = (value: number) => String(value).padStart(2, "0");

function Clock({ title, value, onChange, onClose }: { title: string; value: string; onChange: (time: string) => void; onClose: () => void }) {
  const colors = useColors();
  const { t } = useI18n();
  const [hour, setHour] = useState(Number(value.slice(0, 2)) || 0);
  const [minute, setMinute] = useState(Number(value.slice(3, 5)) || 0);
  const grid = (kind: "hour" | "minute", label: string, choices: number[], chosen: number, choose: (value: number) => void) => (
    <>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.choices}>
        {choices.map((choice) => (
          <Pressable
            key={choice}
            testID={`time-${kind}-${twoDigits(choice)}`}
            accessibilityRole="radio"
            accessibilityLabel={`${label} ${twoDigits(choice)}`}
            accessibilityState={{ checked: choice === chosen }}
            aria-checked={choice === chosen}
            onPress={() => choose(choice)}
            style={({ pressed }) => [
              styles.choice,
              { borderColor: choice === chosen ? colors.primary : colors.border, backgroundColor: choice === chosen ? colors.primary : colors.background },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.dayText, { color: choice === chosen ? colors.primaryText : colors.foreground }]}>{twoDigits(choice)}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
  return (
    <Sheet testID="time-picker" title={title} onClose={onClose}>
      <DirectionView direction="ltr">
        <Text testID="time-shown" accessibilityLiveRegion="polite" style={[styles.clock, { color: colors.foreground }]}>{twoDigits(hour)}:{twoDigits(minute)}</Text>
      </DirectionView>
      {grid("hour", t("timePicker.hour"), Array.from({ length: 24 }, (_, index) => index), hour, setHour)}
      {grid("minute", t("timePicker.minutes"), minuteChoices(minute), minute, setMinute)}
      <VillageButton testID="time-done" icon="check" label={t("timePicker.done")} onPress={() => onChange(`${twoDigits(hour)}:${twoDigits(minute)}`)} />
    </Sheet>
  );
}

/** A time of the day (HH:MM) chosen by touch. */
export function TimeField({ testID, label, value, onChange, disabled }: {
  testID: string;
  label: string;
  value: string;
  onChange: (time: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <FieldButton testID={testID} label={label} icon="schedule" compact empty={false} value={value} disabled={disabled} onPress={() => setOpen(true)} />
      {open ? (
        <Clock
          title={label}
          value={value}
          onClose={() => setOpen(false)}
          onChange={(time) => {
            setOpen(false);
            onChange(time);
          }}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  wide: { alignSelf: "stretch" },
  value: { fontSize: 17, lineHeight: 24, flexShrink: 1 },
  backdrop: { flex: 1, backgroundColor: "rgba(16, 22, 42, 0.72)" },
  center: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 12 },
  sheet: { width: "100%", maxWidth: 400, borderWidth: 1, borderRadius: 24, padding: 14, gap: 8 },
  title: { fontSize: 18, lineHeight: 25, fontWeight: "800", textAlign: "center" },
  monthRow: { flexDirection: "row", alignItems: "center" },
  month: { flex: 1, fontSize: 16, lineHeight: 22, fontWeight: "800", textAlign: "center" },
  arrow: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  week: { flexDirection: "row", gap: 2 },
  weekday: { flex: 1, fontSize: 13, lineHeight: 20, fontWeight: "700", textAlign: "center" },
  day: { flex: 1, minHeight: 44, borderWidth: 2, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  noDay: { flex: 1, minHeight: 44 },
  dayText: { fontSize: 16, lineHeight: 22, fontWeight: "700" },
  off: { opacity: 0.55, fontWeight: "400" },
  label: { fontSize: 14, lineHeight: 20, fontWeight: "700" },
  clock: { fontSize: 34, lineHeight: 42, fontWeight: "900", textAlign: "center" },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "center" },
  choice: { width: 48, minHeight: 44, borderWidth: 1, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.75 },
});
