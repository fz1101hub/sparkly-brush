import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Line } from "react-native-svg";

import MaterialIcons from "@/components/app-icon";
import { DesignText as Text } from "@/components/design-text";
import { DirectionView } from "@/components/direction-view";
import { SessionExtras } from "@/components/session-extras";
import { useBrush } from "@/contexts/brush-context";
import { useI18n } from "@/contexts/locale-context";
import { useBackwards } from "@/hooks/use-backwards";
import { useContentWidth } from "@/hooks/use-content-width";
import { announce } from "@/lib/announce";
import { CONSTELLATIONS, starsLit, zoneAt } from "@/lib/brush-modes";
import { ZONE_KEYS } from "@/lib/session-tips";

const NIGHT = "#070B1F";
const INK = "#E6EAFF";
const DIM = "#4A5480";
const STAR = "#FFE9A8";
/** Where each zone is in the mouth, as in the drawing of the teeth: the child's right is on the left. */
const PLACES = [[0, 1], [3, 2]] as const;

/** «Il cielo in bagno»: a dark evening screen where each zone brushed lights up a constellation. */
export function SkySession() {
  const { t } = useI18n();
  const router = useRouter();
  const brush = useBrush();
  const backwards = useBackwards();
  const insets = useSafeAreaInsets();
  const { width, height } = useContentWidth();
  const size = Math.min(width * 0.42, height * 0.2, 190);
  const active = zoneAt(brush.activeZone, backwards);
  const zoneName = t(ZONE_KEYS[active]);
  const left = Math.max(0, Math.ceil(brush.activeTarget - brush.activeElapsed));
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  // Screen readers hear the zone to brush each time the guided timer moves on.
  useEffect(() => {
    if (brush.isActive) announce(t("home.timer.activeZonePrompt", { zone: zoneName }));
  }, [brush.isActive, t, zoneName]);

  return (
    <View testID="sky-session" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <Pressable
            testID="manual-pause"
            accessibilityRole="button"
            accessibilityLabel={t(brush.manualActive ? "session.pause" : "session.openToothbrush")}
            onPress={() => (brush.manualActive ? void brush.pauseManual() : router.push("/(tabs)/device"))}
            style={styles.back}
          >
            <MaterialIcons name="arrow-back" size={25} color={INK} />
          </Pressable>
          <Text testID="sky-clock" accessibilityLabel={t("stats.seconds", { count: left })} style={styles.clock}>{clock}</Text>
          <View style={styles.back} />
        </View>
        <Text style={styles.zone}>{zoneName}</Text>
        <DirectionView direction="ltr" style={styles.sky}>
          {PLACES.map((row, index) => (
            <View key={index} style={styles.row}>
              {row.map((zone) => {
                const { id, stars, lines } = CONSTELLATIONS[zone];
                const step = zoneAt(zone, backwards);
                const lit = starsLit(brush.activeElapsed, brush.activeTarget, step, stars.length);
                const done = lit === stars.length;
                return (
                  <View
                    key={id}
                    testID={`sky-${id}`}
                    accessible
                    accessibilityLabel={`${t(ZONE_KEYS[zone])}: ${done ? t(`sky.${id}`) : t("sky.stars", { count: lit, total: stars.length })}`}
                    style={[styles.cell, { width: size }, zone === active && styles.activeCell]}
                  >
                    <Svg width={size - 16} height={size - 16} viewBox="0 0 100 100">
                      {done ? lines.map(([from, to]) => <Line key={`${from}-${to}`} x1={stars[from][0]} y1={stars[from][1]} x2={stars[to][0]} y2={stars[to][1]} stroke={STAR} strokeWidth={1} opacity={0.7} />) : null}
                      {stars.map(([x, y], star) => <Circle key={star} cx={x} cy={y} r={star < lit ? 4 : 2} fill={star < lit ? STAR : DIM} />)}
                    </Svg>
                    <Text style={[styles.name, { color: done ? STAR : INK }]}>{done ? t(`sky.${id}`) : " "}</Text>
                  </View>
                );
              })}
            </View>
          ))}
        </DirectionView>
        <SessionExtras ink={INK} paper={NIGHT} stains={false} />
      </ScrollView>
      <Pressable
        testID="manual-start-stop"
        accessibilityRole="button"
        accessibilityLabel={t(brush.manualActive ? "home.timer.stopSession" : "session.openToothbrush")}
        onPress={() => (brush.manualActive ? void brush.stopManual() : router.push("/(tabs)/device"))}
        style={({ pressed }) => [styles.end, { marginBottom: Math.max(16, insets.bottom + 8) }, pressed && styles.pressed]}
      >
        <Text style={styles.endText}>{t(brush.manualActive ? "session.end" : "session.openToothbrush")}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: NIGHT },
  content: { alignItems: "center", gap: 10, paddingHorizontal: 22, paddingTop: 5, paddingBottom: 12, flexGrow: 1 },
  top: { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back: { minWidth: 44, minHeight: 44, justifyContent: "center" },
  clock: { color: INK, fontSize: 44, lineHeight: 54, fontWeight: "900" },
  zone: { color: INK, fontFamily: "BrushlingsDisplay", fontSize: 28, lineHeight: 36, textAlign: "center" },
  sky: { gap: 8 },
  row: { flexDirection: "row", gap: 8, justifyContent: "center" },
  cell: { alignItems: "center", borderRadius: 24, borderWidth: 1.5, borderColor: "transparent", padding: 6 },
  activeCell: { borderColor: DIM },
  name: { fontSize: 14, lineHeight: 20, fontWeight: "800", textAlign: "center" },
  end: { marginHorizontal: 22, minHeight: 52, borderRadius: 18, borderWidth: 1.5, borderColor: DIM, alignItems: "center", justifyContent: "center" },
  endText: { color: INK, fontSize: 17, lineHeight: 24, fontWeight: "800" },
  pressed: { opacity: 0.8 },
});
