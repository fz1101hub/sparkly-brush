import { Camera } from "expo-camera";

/** Asks once; later the system answers by itself with what the family chose. */
export async function requestCamera(): Promise<boolean> {
  try {
    return (await Camera.requestCameraPermissionsAsync()).granted;
  } catch {
    return false;
  }
}
