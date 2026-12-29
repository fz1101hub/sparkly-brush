import { StyleSheet, View } from "react-native";

import { BracesOverlay } from "@/components/braces-overlay";
import { NewSmileOverlay } from "@/components/new-smile-overlay";
import { DesignText as Text } from "@/components/design-text";
import { ReferenceArtwork } from "@/components/reference-artwork";
import { useI18n } from "@/contexts/locale-context";
import { useOptionalCreatureName } from "@/contexts/extras-context";
import type { BracesSettings } from "@/lib/braces";
import {
  getEvolution,
  getEvolutionIndex,
  localizeBrushling,
  type BrushlingDefinition,
} from "@/lib/brushlings";
import { CELL_SIZE, creatureCell } from "@/lib/creature-cells";

/** A creature drawn from the approved artwork (from PR #10), framed or on its own. */
export function BrushlingAvatar({
  creature,
  size = 120,
  level = 1,
  stageIndex,
  framed = true,
  showLevelBadge = true,
  braces = null,
  newSmile = false,
  customName,
}: {
  creature: BrushlingDefinition;
  size?: number;
  level?: number;
  stageIndex?: number;
  framed?: boolean;
  showLevelBadge?: boolean;
  /** The child's braces, drawn on their own creature only. */
  braces?: Pick<BracesSettings, "type" | "elasticColor"> | null;
  /** The two weeks after the braces came off: sparkles around the new smile. */
  newSmile?: boolean;
  /** The name of a friend's creature; without it, the one this child gave to the same kind. */
  customName?: string;
}) {
  const { t } = useI18n();
  const stage = Math.min(
    creature.evolutions.length - 1,
    Math.max(0, stageIndex ?? getEvolutionIndex(creature, level)),
  );
  const evolution = creature.evolutions[stage] ?? getEvolution(creature, level);
  const givenName = useOptionalCreatureName(creature.id);
  const index = creatureCell(creature.id, stage);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        t("avatar.label", { name: customName ?? givenName ?? evolution.name, element: localizeBrushling(creature, t).element, stage: stage + 1 })
        + (braces ? t("braces.avatarSuffix") : "")
        + (newSmile && !braces ? t("braces.newSmileSuffix") : "")
      }
      style={[
        styles.shell,
        {
          width: size,
          height: size,
          borderRadius: size * 0.28,
          backgroundColor: framed ? creature.soft : "transparent",
          borderWidth: framed ? 1 : 0,
          borderColor: `${creature.accent}55`,
        },
      ]}
    >
      <ReferenceArtwork
        region={{ sheet: "creatures", rect: [(index % 4) * CELL_SIZE, Math.floor(index / 4) * CELL_SIZE, CELL_SIZE, CELL_SIZE] }}
        width={size}
        height={size}
        fit="contain"
      />
      {braces ? <BracesOverlay cell={index} size={size} braces={braces} /> : null}
      {newSmile && !braces ? <NewSmileOverlay cell={index} size={size} /> : null}
      {framed && showLevelBadge ? (
        <View style={[styles.levelBadge, { backgroundColor: creature.textAccent }]}>
          <Text style={styles.levelText}>{t("avatar.levelBadge", { level })}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  levelBadge: {
    position: "absolute",
    bottom: 7,
    end: 7,
    minWidth: 42,
    minHeight: 24,
    paddingHorizontal: 8,
    borderRadius: 99,
    alignItems: "center",
    justifyContent: "center",
  },
  levelText: { color: "#FFFFFF", fontSize: 11, lineHeight: 15, fontWeight: "900" },
});
