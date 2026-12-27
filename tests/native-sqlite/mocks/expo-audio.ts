/** `expo-audio` for the tests on real files: a player that has already read its file, for three minutes. */
export function createAudioPlayer() {
  return { isLoaded: true, duration: 180, remove: () => undefined };
}
