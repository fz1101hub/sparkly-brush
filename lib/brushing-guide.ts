import type { AgeGroup } from "@/lib/dental-care";

/**
 * «Come aiutarli a lavarsi i denti»: who holds the toothbrush at each age, how much toothpaste,
 * where to stand, and the floss. From the NHS, Leeds Community Healthcare and the American Academy
 * of Pediatric Dentistry; listed with their sources, for the dentist's review, in
 * docs/contenuti-da-validare-2026-10-27.md.
 */
export const GUIDE_STEPS: Record<AgeGroup, number> = { under3: 4, "3to6": 5, over6: 5 };
export const FLOSS_STEPS = 3;
export const REFUSAL_STEPS = 3;
