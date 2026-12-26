import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { FamilyBackupCard } from "@/components/family-backup-card";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import type { TranslationKey } from "@/lib/i18n";

export type PhoneSide = "old" | "new";
type Step = {
  id: string;
  text: TranslationKey;
  /** The family file is made or opened right there, inside the step. */
  backup?: "export" | "restore";
  link?: { label: TranslationKey; route: "/(tabs)/settings?group=reminders" | "/(tabs)/device" | "/(tabs)/settings?group=app" | "/(tabs)/parent" };
};

/** What the family file does not carry (handle, notifications, adult lock) is a step of its own. */
export const NEW_PHONE_STEPS: Record<PhoneSide, readonly Step[]> = {
  old: [
    { id: "update", text: "newPhone.old.update" },
    { id: "save", text: "newPhone.old.save", backup: "export" },
    { id: "check", text: "newPhone.old.check" },
    { id: "keep", text: "newPhone.old.keep" },
    { id: "wipe", text: "newPhone.old.wipe", link: { label: "newPhone.openPrivacy", route: "/(tabs)/settings?group=app" } },
  ],
  new: [
    { id: "file", text: "newPhone.new.file" },
    { id: "open", text: "newPhone.new.open", backup: "restore" },
    { id: "children", text: "newPhone.new.children", link: { label: "newPhone.openFamily", route: "/(tabs)/parent" } },
    { id: "reminders", text: "newPhone.new.reminders", link: { label: "newPhone.openReminders", route: "/(tabs)/settings?group=reminders" } },
    { id: "handle", text: "newPhone.new.handle", link: { label: "newPhone.openHandle", route: "/(tabs)/device" } },
    { id: "lock", text: "newPhone.new.lock", link: { label: "newPhone.openLock", route: "/(tabs)/settings?group=app" } },
  ],
};

/** «Passa al telefono nuovo»: the steps on each of the two phones, to tick one by one. */
export function NewPhoneGuide({ initialSide = "old" }: { initialSide?: PhoneSide }) {
  const colors = useColors();
  const router = useRouter();
  const { t } = useI18n();
  const [side, setSide] = useState<PhoneSide>(initialSide);
  const [done, setDone] = useState<readonly string[]>([]);
  const steps = NEW_PHONE_STEPS[side];
  const finished = steps.every((step) => done.includes(`${side}-${step.id}`));
  return (
    <>
      <VillageCard>
        <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("newPhone.intro")}</Text>
        <ChoiceChips<PhoneSide>
          label={t("newPhone.which")}
          testIDPrefix="new-phone"
          value={side}
          onChange={setSide}
          options={[
            { value: "old", label: t("newPhone.oldPhone") },
            { value: "new", label: t("newPhone.newPhone") },
          ]}
        />
      </VillageCard>
      {steps.map((step, index) => {
        const id = `${side}-${step.id}`;
        const checked = done.includes(id);
        const label = t("newPhone.step", { number: index + 1, text: t(step.text) });
        const { link } = step;
        return (
          <VillageCard key={id}>
            <Pressable
              testID={`new-phone-step-${id}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              aria-checked={checked}
              accessibilityLabel={label}
              onPress={() => setDone((current) => (checked ? current.filter((item) => item !== id) : [...current, id]))}
              style={({ pressed }) => [styles.step, pressed && styles.pressed]}
            >
              <MaterialIcons accessible={false} name={checked ? "check-circle" : "radio-button-unchecked"} size={26} color={checked ? colors.primary : colors.muted} />
              <Text style={[villageStyles.body, styles.text, { color: colors.foreground }]}>{label}</Text>
            </Pressable>
            {step.backup ? <FamilyBackupCard only={step.backup} /> : null}
            {link ? (
              <VillageButton testID={`new-phone-link-${id}`} secondary icon="arrow-forward" label={t(link.label)} onPress={() => router.push(link.route)} />
            ) : null}
          </VillageCard>
        );
      })}
      {finished ? (
        <View testID="new-phone-finished">
          <VillageCard>
            <Text accessibilityRole="alert" style={[villageStyles.title, { color: colors.foreground }]}>
              {t(side === "old" ? "newPhone.oldDone" : "newPhone.newDone")}
            </Text>
          </VillageCard>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: "row", gap: 10, minHeight: 48, alignItems: "center" },
  text: { flex: 1 },
  pressed: { opacity: 0.84 },
});
