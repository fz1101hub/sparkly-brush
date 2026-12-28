import { useState } from "react";
import { Image, StyleSheet } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { MonsterCamera } from "@/components/monster-camera";
import { NumberedSteps } from "@/components/numbered-steps";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey } from "@/lib/day-progress";
import { cleanLine } from "@/lib/dental-notes";
import { confirmDestructive } from "@/lib/dialogs";
import { MAX_MONSTER_NAME, monsterUri } from "@/lib/drawn-monster";

/** The child draws the germ to beat; its picture takes the place of the usual one. */
export function MyMonster() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { extras, apply, ready } = useExtras();
  const { requireParent } = useParentGate();
  const today = localDateKey(useCurrentDayTimestamp());
  const [name, setName] = useState<string | null>(null);
  if (!ready) return null;
  const { monster } = extras;
  const body = [villageStyles.body, { color: colors.foreground }];
  return (
    <>
      <Text style={body}>{t("monster.text")}</Text>
      {monster ? (
        <VillageCard>
          <Image testID="monster-picture" accessibilityLabel={monster.name || t("monster.title")} source={{ uri: monsterUri(monster) }} style={[styles.picture, { borderColor: colors.border }]} />
          <Text style={[body, styles.strong]}>{t("monster.name")}</Text>
          <TextInput
            testID="monster-name"
            accessibilityLabel={t("monster.name")}
            value={name ?? monster.name}
            onChangeText={setName}
            maxLength={MAX_MONSTER_NAME}
            style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
          />
          <VillageButton
            testID="monster-save-name"
            icon="check"
            label={t("monster.saveName")}
            disabled={name === null || cleanLine(name, MAX_MONSTER_NAME) === monster.name}
            onPress={() => runAction(apply((previous) => (previous.monster ? { ...previous, monster: { ...previous.monster, name: cleanLine(name, MAX_MONSTER_NAME) } } : previous)).then(() => setName(null)))}
          />
          <Text style={body}>{t("monster.where")}</Text>
          <VillageButton
            testID="monster-remove"
            secondary
            icon="delete-outline"
            label={t("monster.remove")}
            onPress={() => requireParent(() => confirmDestructive({
              title: t("monster.remove"),
              message: t("monster.removeText"),
              cancelLabel: t("common.cancel"),
              confirmLabel: t("common.delete"),
              onConfirm: () => runAction(apply((previous) => ({ ...previous, monster: null })).then(() => setName(null))),
            }))}
          />
        </VillageCard>
      ) : null}
      <VillageCard>
        <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t(monster ? "monster.another" : "monster.first")}</Text>
        <NumberedSteps testID="monster-steps" steps={[t("monster.step.1"), t("monster.step.2"), t("monster.step.3")]} />
        <MonsterCamera onTaken={(image) => runAction(apply((previous) => ({ ...previous, monster: { image, name: previous.monster?.name ?? "", day: today } })))} />
      </VillageCard>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("monster.note")}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: "700" },
  picture: { width: "100%", maxWidth: 320, aspectRatio: 1, alignSelf: "center", borderRadius: 22, borderWidth: 2 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
});
