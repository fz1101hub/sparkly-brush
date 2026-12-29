/**
 * «Telefono a faccia in giù»: a brushing without the screen. The phone is put down on its front,
 * the brushing starts and only the voice and the vibrations guide it.
 */
const HOLD_MS = 900;
/** The child has this long to put the phone down; then the sensor is turned off. */
export const FACE_DOWN_WAIT_MS = 60_000;

/** Android gives +1 with the screen up, the iPhone −1. */
export function isFaceDown(z: number, os: string): boolean {
  return (os === "ios" ? z : -z) > 0.85;
}

/** Since when the phone lies still on its front; null when it does not. */
export const faceDownSince = (since: number | null, down: boolean, now: number) => (down ? since ?? now : null);
export const faceDownLongEnough = (since: number | null, now: number) => since !== null && now - since >= HOLD_MS;

/** Vibrations that tell the zone also with the voice off: two for the second, three, four. */
export function zoneBuzz(step: number): number[] {
  return Array.from({ length: step + 1 }, () => [180, 260]).flat();
}
export const END_BUZZ = [0, 900];

/** How long after the phone was put down its brushing can begin. */
const STARTS_WITHIN_MS = 10_000;
let putDownAt = -Infinity;
export const markFaceDown = (now = Date.now()) => {
  putDownAt = now;
};
/** Asked when a brushing begins: is nobody looking at the screen? Told once, for that brushing only. */
export function takeFaceDown(now = Date.now()): boolean {
  const guided = now - putDownAt < STARTS_WITHIN_MS;
  putDownAt = -Infinity;
  return guided;
}
