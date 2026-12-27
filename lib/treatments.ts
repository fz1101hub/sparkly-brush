import type { IconName } from "@/components/app-icon";

/**
 * «Che cosa mi fa la dentista?»: four treatments told to a child in simple and true words, with
 * what they will hear and feel. Sources in docs/contenuti-da-validare-2026-10-27.md.
 */
export const TREATMENTS = [
  { id: "cleaning", icon: "auto-awesome", steps: 3 },
  { id: "sealant", icon: "shield", steps: 4 },
  { id: "xray", icon: "photo-camera", steps: 3 },
  { id: "filling", icon: "healing", steps: 5 },
] as const satisfies readonly { id: string; icon: IconName; steps: number }[];
export type TreatmentId = (typeof TREATMENTS)[number]["id"];
