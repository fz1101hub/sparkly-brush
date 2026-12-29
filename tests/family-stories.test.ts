import { describe, expect, it, vi } from "vitest";

vi.mock("@react-native-async-storage/async-storage", () => ({ default: { getItem: async () => null, setItem: async () => undefined } }));

import { cleanStory, joinFamilyStories, MAX_FAMILY_STORIES, MAX_STORY_PAGE, normalizeFamilyStories, type FamilyStory } from "@/lib/family-stories";
import { familyStoryKey, missingPages, normalizeHomeVoices, readingsOf } from "@/lib/home-voices";

const story: FamilyStory = { id: "s1", title: "Il drago", hero: "bloopi", locale: "it", pages: ["C’era una volta un drago.", "Fine."] };

describe("storie scritte in casa", () => {
  it("bastano un titolo e una pagina; le pagine vuote si saltano", () => {
    expect(cleanStory({ ...story, title: "  Il\n drago ", pages: ["", " C’era\r\nuna volta ", "  ", "Fine."] })).toMatchObject({ title: "Il drago", pages: ["C’era\nuna volta", "Fine."] });
    expect(cleanStory({ ...story, title: " " })).toBeNull();
    expect(cleanStory({ ...story, pages: ["  ", ""] })).toBeNull();
    expect(cleanStory({ ...story, pages: ["a", "b", "c", "d", "e"] })?.pages).toEqual(["a", "b", "c", "d"]);
    expect(cleanStory({ ...story, pages: ["a".repeat(900)] })?.pages[0]).toHaveLength(MAX_STORY_PAGE);
  });

  it("un file inventato non riempie la biblioteca", () => {
    expect(normalizeFamilyStories("x").stories).toEqual([]);
    const odd = { stories: [null, { id: "../x", title: "a", pages: ["b"] }, { ...story, hero: "drago", locale: "xx" }, ...Array.from({ length: 50 }, (_, index) => ({ ...story, id: `s-${index}` }))] };
    const { stories } = normalizeFamilyStories(odd);
    expect(stories).toHaveLength(MAX_FAMILY_STORIES);
    expect(stories[0]).toEqual(story);
  });

  it("unire due telefoni aggiunge le storie che mancano", () => {
    const mine = normalizeFamilyStories({ stories: [story] });
    const theirs = normalizeFamilyStories({ stories: [{ ...story, title: "Altro titolo" }, { ...story, id: "s2", title: "La fata" }] });
    expect(joinFamilyStories(mine, theirs).stories.map((item) => item.title)).toEqual(["Il drago", "La fata"]);
  });

  it("con la voce di casa bastano le pagine che la storia ha", () => {
    const page = { file: "a.m4a", seconds: 5 };
    const { readings } = normalizeHomeVoices({ readings: [{ id: "r1", story: familyStoryKey("s1"), reader: "zia", createdAt: 1, pages: [page, page] }, { id: "r2", story: "casa-../x", reader: "zia", createdAt: 1, pages: [page] }] });
    expect(readings).toHaveLength(1);
    expect(missingPages(readings[0], 2)).toBe(0);
    expect(missingPages(readings[0], 3)).toBe(1);
    expect(readingsOf({ version: 1, readings }, familyStoryKey("s1"), 2)).toHaveLength(1);
    expect(readingsOf({ version: 1, readings }, familyStoryKey("s1"), 3)).toHaveLength(0);
  });
});
