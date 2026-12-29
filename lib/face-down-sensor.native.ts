import { Accelerometer } from "expo-sensors";
import { Platform } from "react-native";

import { faceDownLongEnough, faceDownSince, isFaceDown } from "@/lib/face-down";

export const faceDownAvailable = true;

/** Read only while the child is putting the phone down: the sensor stops at once afterwards. */
export function watchFaceDown(onDown: () => void): () => void {
  let since: number | null = null;
  let done = false;
  Accelerometer.setUpdateInterval(200);
  const subscription = Accelerometer.addListener(({ z }) => {
    if (done) return;
    since = faceDownSince(since, isFaceDown(z, Platform.OS), Date.now());
    if (!faceDownLongEnough(since, Date.now())) return;
    done = true;
    subscription.remove();
    onDown();
  });
  return () => {
    done = true;
    subscription.remove();
  };
}
