import { Image, StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";

import { DesignText as Text } from "@/components/design-text";
import { DirectionView } from "@/components/direction-view";
import { ReferenceArtwork } from "@/components/reference-artwork";
import { isBrushlingId } from "@/lib/brushlings";
import { creatureFaceSvg, placeSvg, roleSvg, signSvg, tailSvg } from "@/lib/comic-art";
import { BARE_FACES, FACE_CORNER } from "@/lib/comic-faces";
import { ACTOR, BALLOON, PANEL_UNITS, PAPER, PROP, SIGN_SIZE, STORY_PAPER, TAIL } from "@/lib/comic-sheet";
import { balloonOf, type ComicActor, type ComicPanel as Panel, type ComicSide } from "@/lib/comics";
import { CELL_SIZE, creatureCell } from "@/lib/creature-cells";

const INK = "#17213A";

function Actor({ actor, side, unit, monster }: { actor: ComicActor; side: ComicSide; unit: number; monster: string | null }) {
  const size = ACTOR.size * unit;
  const drawn = actor.who === "monster" ? monster : null;
  const sign = signSvg(actor.face);
  const cell = isBrushlingId(actor.who) ? creatureCell(actor.who, actor.stage) : null;
  const face = cell === null ? null : creatureFaceSvg(actor.face, cell);
  const scale = size / CELL_SIZE;
  return (
    <View style={[styles.absolute, { left: (side === "left" ? ACTOR.side : PANEL_UNITS.width - ACTOR.side - ACTOR.size) * unit, bottom: ACTOR.bottom * unit, width: size, height: size }]}>
      {/* They look at each other; a drawing made by the child is never turned over. */}
      <View style={[{ width: size, height: size }, side === "right" && !drawn ? styles.turned : null]}>
        {cell !== null ? (
          <>
            <ReferenceArtwork region={{ sheet: "creatures", rect: [(cell % 4) * CELL_SIZE, Math.floor(cell / 4) * CELL_SIZE, CELL_SIZE, CELL_SIZE] }} width={size} height={size} fit="contain" />
            {face ? (
              <>
                <Image
                  accessible={false}
                  source={{ uri: `data:image/jpeg;base64,${BARE_FACES[cell].image}` }}
                  style={[styles.absolute, {
                    left: BARE_FACES[cell].rect[0] * scale,
                    top: BARE_FACES[cell].rect[1] * scale,
                    width: BARE_FACES[cell].rect[2] * scale,
                    height: BARE_FACES[cell].rect[3] * scale,
                    borderRadius: FACE_CORNER * scale,
                  }]}
                />
                <SvgXml xml={face} width={size} height={size} style={styles.corner} />
              </>
            ) : null}
          </>
        ) : drawn ? (
          <Image testID="comic-drawn-monster" accessible={false} source={{ uri: drawn }} style={[styles.absolute, { left: size * 0.08, top: size * 0.12, width: size * 0.84, height: size * 0.84, borderRadius: 14 * unit }]} />
        ) : isBrushlingId(actor.who) ? null : <SvgXml xml={roleSvg(actor.who, actor.face)} width={size} height={size} style={styles.corner} />}
      </View>
      {sign ? (
        <View style={[styles.absolute, { top: 0, left: side === "left" ? 0 : size - SIGN_SIZE * unit }]}>
          <SvgXml xml={sign} width={SIGN_SIZE * unit} height={SIGN_SIZE * unit} />
        </View>
      ) : null}
    </View>
  );
}

/** One picture of the comic, as wide as asked: everything in it grows together, the words too. */
export function ComicPanel({ panel, words, width, monster, label, testID }: { panel: Panel; words: string; width: number; monster: string | null; label: string; testID?: string }) {
  const unit = width / PANEL_UNITS.width;
  const height = PANEL_UNITS.height * unit;
  const side = balloonOf(panel);
  return (
    <View testID={testID} accessible accessibilityRole="image" accessibilityLabel={label} style={[styles.panel, { width, height, borderRadius: 10 * unit }]}>
      <DirectionView direction="ltr" accessible={false} style={{ width, height }}>
        <SvgXml xml={placeSvg(panel.place)} width={width} height={height} style={styles.corner} />
        {panel.left ? <Actor actor={panel.left} side="left" unit={unit} monster={monster} /> : null}
        {panel.right ? <Actor actor={panel.right} side="right" unit={unit} monster={monster} /> : null}
        {panel.prop ? (
          <Text allowFontScaling={false} style={[styles.absolute, styles.prop, { left: (PANEL_UNITS.width / 2 - PROP.size) * unit, width: 2 * PROP.size * unit, bottom: PROP.bottom * unit, fontSize: PROP.size * unit, lineHeight: PROP.size * 1.25 * unit }]}>{panel.prop}</Text>
        ) : null}
        {words ? (
          <View
            testID={testID ? `${testID}-words` : undefined}
            style={[styles.absolute, styles.balloon, {
              top: BALLOON.top * unit, left: BALLOON.side * unit, right: BALLOON.side * unit,
              paddingVertical: BALLOON.padding * unit * 0.7, paddingHorizontal: 2 * BALLOON.padding * unit, borderWidth: 1.6 * unit,
            }, side ? { borderRadius: BALLOON.corner * unit, backgroundColor: PAPER } : { borderRadius: 4 * unit, backgroundColor: STORY_PAPER }]}
          >
            {/* A picture, like the rest: the same words can be read larger under it. */}
            <Text allowFontScaling={false} style={[styles.words, { fontSize: 14 * unit, lineHeight: 18.5 * unit }]}>{words}</Text>
            {side ? (
              <View style={[styles.absolute, { bottom: -(TAIL.height - 2.4) * unit }, side === "left" ? { left: TAIL.side * unit } : { right: TAIL.side * unit }]}>
                <SvgXml xml={tailSvg(side)} width={TAIL.width * unit} height={TAIL.height * unit} />
              </View>
            ) : null}
          </View>
        ) : null}
        <View style={[styles.frame, { borderWidth: 2 * unit, borderRadius: 10 * unit }]} />
      </DirectionView>
    </View>
  );
}

const styles = StyleSheet.create({
  absolute: { position: "absolute" },
  corner: { position: "absolute", left: 0, top: 0 },
  panel: { overflow: "hidden" },
  frame: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderColor: INK, pointerEvents: "none" },
  turned: { transform: [{ scaleX: -1 }] },
  prop: { textAlign: "center" },
  balloon: { borderColor: INK, alignItems: "center", justifyContent: "center" },
  words: { color: INK, fontWeight: "800", textAlign: "center" },
});
