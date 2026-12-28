import { CameraView, useCameraPermissions } from "expo-camera";
import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useColors } from "@/hooks/use-colors";
import { MAX_MONSTER_BASE64, MONSTER_WIDTH } from "@/lib/drawn-monster";

const discard = (uri: string) => {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // In the cache folder: the system clears it anyway.
  }
};

/** The drawing made small, as text to keep in the child's record; the two files are removed. */
async function smallPicture(uri: string): Promise<string> {
  const picture = await ImageManipulator.manipulate(uri).resize({ width: MONSTER_WIDTH }).renderAsync();
  // A drawing full of colours can be larger than usual: then with less detail.
  for (const compress of [0.7, 0.4]) {
    const saved = await picture.saveAsync({ format: SaveFormat.JPEG, compress, base64: true });
    discard(saved.uri);
    const image = (saved.base64 ?? "").replace(/\s/g, "");
    if (image && image.length <= MAX_MONSTER_BASE64) return image;
  }
  throw new Error("The picture is too large");
}

/** The back camera, opened by a grown-up, for one picture of the drawing. */
export function MonsterCamera({ onTaken }: { onTaken: (image: string) => void }) {
  const colors = useColors();
  const { t } = useI18n();
  const { requireParent } = useParentGate();
  const [permission, requestPermission] = useCameraPermissions();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<"starting" | "ready" | "taking">("starting");
  const [error, setError] = useState<"monster.denied" | "monster.failed" | null>(null);
  const camera = useRef<CameraView>(null);
  // Leaving the page closes the camera: the tabs stay mounted.
  useFocusEffect(useCallback(() => () => setOpen(false), []));

  const start = async () => {
    setError(null);
    const granted = permission?.granted || (await requestPermission().catch(() => null))?.granted;
    if (!granted) {
      setError("monster.denied");
      return;
    }
    setPhase("starting");
    setOpen(true);
  };
  const take = async () => {
    setPhase("taking");
    setError(null);
    try {
      const picture = await camera.current?.takePictureAsync({ quality: 0.8, shutterSound: false });
      if (!picture) throw new Error("No picture");
      try {
        onTaken(await smallPicture(picture.uri));
      } finally {
        discard(picture.uri);
      }
      setOpen(false);
    } catch {
      setError("monster.failed");
      setPhase("ready");
    }
  };
  return (
    <View style={styles.stack}>
      {open ? (
        <>
          <View style={[styles.frame, { borderColor: colors.primary }]} accessible accessibilityLabel={t("monster.frame")}>
            <CameraView ref={camera} style={styles.camera} facing="back" animateShutter={false} onCameraReady={() => setPhase((current) => (current === "starting" ? "ready" : current))} />
          </View>
          <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("monster.onlyDrawing")}</Text>
          <VillageButton testID="monster-take" icon="photo-camera" label={t("monster.take")} disabled={phase !== "ready"} onPress={() => void take()} />
          <VillageButton testID="monster-close" secondary icon="close" label={t("common.cancel")} onPress={() => setOpen(false)} />
        </>
      ) : (
        <VillageButton testID="monster-camera" icon="photo-camera" label={t("monster.openCamera")} onPress={() => requireParent(() => void start())} />
      )}
      {error ? <Text testID="monster-error" accessibilityLiveRegion="polite" style={[villageStyles.body, { color: colors.error }]}>{t(error)}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  frame: { width: "100%", maxWidth: 360, aspectRatio: 1, alignSelf: "center", borderRadius: 22, borderWidth: 3, overflow: "hidden" },
  camera: { flex: 1 },
});
