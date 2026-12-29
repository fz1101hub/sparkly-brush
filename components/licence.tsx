import { Pressable, StyleSheet, View } from "react-native";

import MaterialIcons from "@/components/app-icon";
import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrushling } from "@/contexts/brushling-context";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { CREATURE_EMOJI } from "@/lib/avatar";
import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { learnedSkills, LICENCE_SKILLS, licenceDay, licenceHtml, type LicenceSkill } from "@/lib/licence";
import { printHtml } from "@/lib/print";

/** Five skills, each confirmed by a grown-up, and the licence to print. */
export function ToothbrushLicence() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { extras, apply, ready } = useExtras();
  const { selectedId } = useBrushling();
  const { requireParent } = useParentGate();
  const name = useChildName();
  const today = localDateKey(useCurrentDayTimestamp());
  if (!ready) return null;
  const { licence } = extras;
  const done = learnedSkills(licence).length;
  const issued = licenceDay(licence);
  const date = (day: string) => formatDate(parseLocalDateKey(day), { day: "numeric", month: "long", year: "numeric" });
  const toggle = (skill: LicenceSkill) => requireParent(() => runAction(apply((previous) => {
    const { [skill]: known, ...others } = previous.licence;
    return { ...previous, licence: known ? others : { ...others, [skill]: today } };
  })));
  const body = [villageStyles.body, { color: colors.foreground }];
  return (
    <>
      <Text style={body}>{t("licence.text")}</Text>
      <VillageCard>
        <Text testID="licence-count" accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("licence.count", { count: done, total: LICENCE_SKILLS.length })}</Text>
        {LICENCE_SKILLS.map((skill) => {
          const day = licence[skill];
          return (
            <Pressable
              key={skill}
              testID={`licence-${skill}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: Boolean(day) }}
              aria-checked={Boolean(day)}
              onPress={() => toggle(skill)}
              style={({ pressed }) => [styles.skill, { borderColor: colors.border }, pressed && styles.pressed]}
            >
              <MaterialIcons accessible={false} name={day ? "check-circle" : "radio-button-unchecked"} size={26} color={colors.primary} />
              <View style={styles.copy}>
                <Text style={[body, styles.strong]}>{t(`licence.skill.${skill}`)}</Text>
                {day ? <Text style={[villageStyles.small, { color: colors.muted }]}>{date(day)}</Text> : null}
              </View>
            </Pressable>
          );
        })}
        <Text style={[villageStyles.small, { color: colors.muted }]}>{t("licence.confirm")}</Text>
      </VillageCard>
      {issued ? (
        <View testID="licence-ready" style={styles.ready}>
          <Text accessible={false} style={styles.big}>{CREATURE_EMOJI[selectedId]}🪪</Text>
          <Text accessibilityRole="header" style={[villageStyles.title, styles.dark, styles.center]}>{name ? t("licence.ready", { name }) : t("licence.readyAlone")}</Text>
          <Text style={[villageStyles.body, styles.dark, styles.center]}>{t("licence.withYou")}</Text>
          <VillageButton testID="licence-print" icon="print" label={t("licence.print")} onPress={() => runAction(printHtml(licenceHtml(name, CREATURE_EMOJI[selectedId], date(issued), t)))} />
        </View>
      ) : null}
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("licence.note")}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: "800" },
  skill: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  copy: { flex: 1 },
  pressed: { opacity: 0.8 },
  // Pink in every theme, as the licence on paper, with its own dark text.
  ready: { borderWidth: 2, borderColor: "#D6336C", backgroundColor: "#FFDDE8", borderRadius: 22, padding: 18, gap: 10, alignItems: "center" },
  big: { fontSize: 56, lineHeight: 70 },
  dark: { color: "#17213A" },
  center: { textAlign: "center" },
});
