import { Pressable, StyleSheet, View } from "react-native";

import { SessionBand } from "@/components/brush-band";
import { DesignText as Text } from "@/components/design-text";
import { SessionCompanion } from "@/components/session-companion";
import { SessionMirror } from "@/components/session-mirror";
import { useBrush } from "@/contexts/brush-context";
import { useExtras } from "@/contexts/extras-context";
import { useGrownUps } from "@/contexts/grown-ups-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useBackwards } from "@/hooks/use-backwards";
import { reverseText } from "@/lib/brush-modes";
import { companionOf } from "@/lib/grown-ups";
import type { TranslationKey } from "@/lib/i18n";
import { surfaceAt, type Surface } from "@/lib/session-tips";

const SURFACES: readonly Surface[] = ["outer", "inner", "chewing"];
/** For children who can't read yet (voce 40): pictures instead of words. */
const SURFACE_ICONS: Record<Surface, string> = { outer: "😁", inner: "👅", chewing: "🍎" };

function clock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

/**
 * Under the mouth zones while brushing: the surface of the zone to brush now (voce 55: outside,
 * inside, on top, a third of the zone each) and «Spazziamo insieme» (voce 27), the grown-up's
 * own countdown next to the child's, and the mirror (voce 76) when the parent turned it on.
 * `ink` and `paper` are the session's text and background: light on dark in the dark themes.
 * `stains`: not in the evening sky, where the stars say the same.
 */
export function SessionExtras({ ink, paper, stains = true }: { ink: string; paper: string; stains?: boolean }) {
  const runAction = useAsyncAction();
  const { t } = useI18n();
  const brush = useBrush();
  const { extras, apply, ready } = useExtras();
  const person = companionOf(useGrownUps().data);
  const backwards = useBackwards();
  if (!brush.isActive) return null;
  const current = surfaceAt(brush.activeElapsed, brush.activeTarget);
  const label = t(`surface.${current}` as TranslationKey);
  return (
    <View style={styles.stack}>
      {backwards ? <Text testID="session-backwards" accessibilityLabel={t("backwards.title")} style={[styles.chipText, { color: ink }]}>🔄 {reverseText(t("backwards.title"))}</Text> : null}
      {stains ? <SessionCompanion ink={ink} /> : null}
      <SessionBand ink={ink} />
      <View
        testID="session-surface"
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={t("surface.now", { surface: label })}
        style={styles.row}
      >
        {SURFACES.map((surface) => {
          const active = surface === current;
          return (
            <View key={surface} style={[styles.chip, { borderColor: ink, backgroundColor: active ? ink : "transparent" }]}>
              <Text style={[styles.chipText, { color: active ? paper : ink }]}>
                {extras.preReader ? SURFACE_ICONS[surface] : t(`surface.${surface}` as TranslationKey)}
              </Text>
            </View>
          );
        })}
      </View>
      {extras.preReader ? null : <Pressable
        testID="brush-together"
        accessibilityRole="switch"
        accessibilityState={{ checked: extras.brushTogether }}
        aria-checked={extras.brushTogether}
        disabled={!ready}
        onPress={() => runAction(apply((previous) => ({ ...previous, brushTogether: !previous.brushTogether })))}
        style={[styles.together, { borderColor: ink }]}
      >
        <Text style={[styles.chipText, { color: ink }]}>
          {extras.brushTogether
            ? person
              ? t("together.person", { name: person.name, time: clock(brush.activeTarget - brush.activeElapsed) })
              : t("together.parent", { time: clock(brush.activeTarget - brush.activeElapsed) })
            : t("together.toggle")}
        </Text>
      </Pressable>}
      {extras.mirror ? <SessionMirror ink={ink} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { alignItems: "center", gap: 6, marginTop: 4 },
  row: { flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "center" },
  chip: { borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 10, minHeight: 32, justifyContent: "center" },
  chipText: { fontSize: 14, lineHeight: 20, fontWeight: "800" },
  together: { borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 12, minHeight: 44, justifyContent: "center" },
});
