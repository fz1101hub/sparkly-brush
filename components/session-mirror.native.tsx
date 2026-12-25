import { CameraView, useCameraPermissions } from "expo-camera";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useI18n } from "@/contexts/locale-context";

/**
 * «Specchio» (voce 76): the front camera as a mirror while brushing. It only shows the picture:
 * nothing is taken, recorded or saved, and the camera closes when the session ends (the session
 * extras unmount) or when the child closes it. The parent gives the camera permission when turning
 * the mirror on: asking here would pause the session, because the dialog covers the app.
 */
export function SessionMirror({ ink }: { ink: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [permission] = useCameraPermissions();

  return (
    <View style={styles.stack}>
      <Pressable
        testID="session-mirror-toggle"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={[styles.button, { borderColor: ink }]}
      >
        <Text style={[styles.label, { color: ink }]}>{open ? t("mirror.close") : t("mirror.open")}</Text>
      </Pressable>
      {open && permission?.granted ? (
        <View testID="session-mirror" style={[styles.frame, { borderColor: ink }]} accessible accessibilityLabel={t("mirror.label")}>
          <CameraView style={styles.camera} facing="front" mirror animateShutter={false} active={open} />
        </View>
      ) : null}
      {open && permission && !permission.granted ? (
        <Text testID="session-mirror-denied" style={[styles.text, { color: ink }]}>{t("mirror.denied")}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { alignItems: "center", gap: 6 },
  button: { borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 12, minHeight: 44, justifyContent: "center" },
  label: { fontSize: 14, lineHeight: 20, fontWeight: "800" },
  text: { fontSize: 14, lineHeight: 20, textAlign: "center", maxWidth: 280 },
  frame: { width: 220, height: 165, borderRadius: 20, borderWidth: 2, overflow: "hidden" },
  camera: { flex: 1 },
});
