/** The browser has no sensor to rely on: the brushing without the screen is only in the app. */
export const faceDownAvailable = false;
export function watchFaceDown(_onDown: () => void): () => void {
  return () => undefined;
}
