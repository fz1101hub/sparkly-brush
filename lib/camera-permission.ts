/** The mirror needs the phone's front camera: on the web there is none to ask for (voce 76). */
export async function requestCamera(): Promise<boolean> {
  return false;
}
