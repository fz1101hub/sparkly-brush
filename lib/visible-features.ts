/**
 * What the child sees (chosen by the parent, per child): the extra activities can be hidden, one
 * by one or all together with the «versione essenziale». Hiding never deletes anything: progress
 * keeps being recorded and is all there when the activity is shown again.
 */
export const HIDEABLE_FEATURES = ["village", "album", "stories", "challenges"] as const;
export type HideableFeature = (typeof HIDEABLE_FEATURES)[number];

export function normalizeHiddenFeatures(value: unknown): HideableFeature[] {
  return Array.isArray(value) ? HIDEABLE_FEATURES.filter((feature) => value.includes(feature)) : [];
}

export function isEssential(hidden: readonly HideableFeature[]): boolean {
  return HIDEABLE_FEATURES.every((feature) => hidden.includes(feature));
}

export function withFeature(hidden: readonly HideableFeature[], feature: HideableFeature, shown: boolean): HideableFeature[] {
  return HIDEABLE_FEATURES.filter((item) => (item === feature ? !shown : hidden.includes(item)));
}

/** Buildings that stay when the village is hidden: they are a diary and a health aid, not games. */
export const ALWAYS_SHOWN_BUILDINGS: readonly string[] = ["dentist", "mouse"];

export function isBuildingShown(id: string, hidden: readonly HideableFeature[]): boolean {
  if (id === "library") return !hidden.includes("stories");
  return !hidden.includes("village") || ALWAYS_SHOWN_BUILDINGS.includes(id);
}

/** The first week's discoveries (voce 18) that point to a hidden activity are skipped. */
export function isDiscoveryShown(id: string, hidden: readonly HideableFeature[]): boolean {
  if (id === "album") return !hidden.includes("album");
  if (id === "quiz") return !hidden.includes("village");
  return true;
}
