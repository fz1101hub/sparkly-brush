import { describe, expect, it, vi } from "vitest";

vi.mock("@react-native-async-storage/async-storage", () => ({ default: { getItem: async () => null, setItem: async () => undefined } }));

import { answersRepeated, cleanQuestion, familyOptions, joinFamilyQuiz, MAX_FAMILY_QUESTIONS, normalizeFamilyQuiz, pickFamilyRound } from "@/lib/family-quiz";
import { MAX_HOME_READINGS, normalizeHomeVoices, normalizeSavedReadings, readingsOf } from "@/lib/home-voices";

const cat = { id: "q1", question: "Come si chiamava il gatto della nonna?", answers: ["Briciola", "Fufi"], fact: "Dormiva nel forno spento." };

describe("il quiz di casa", () => {
  it("una domanda vuole la risposta giusta e almeno una sbagliata, diversa", () => {
    expect(cleanQuestion({ ...cat, answers: [" Briciola ", "", "Fufi"] })?.answers).toEqual(["Briciola", "Fufi"]);
    expect(cleanQuestion({ ...cat, answers: ["Briciola", ""] })).toBeNull();
    expect(cleanQuestion({ ...cat, answers: ["", "Fufi", "Micio"] })).toBeNull();
    expect(cleanQuestion({ ...cat, answers: ["Briciola", "BRICIOLA"] })).toBeNull();
    expect(answersRepeated(["Briciola", "briciola ", ""])).toBe(true);
    expect(answersRepeated(["", "", ""])).toBe(false);
  });

  it("un giro ha al massimo tre domande e una sola risposta giusta", () => {
    const questions = Array.from({ length: 5 }, (_, index) => ({ ...cat, id: `q${index}` }));
    expect(new Set(pickFamilyRound(questions).map((question) => question.id)).size).toBe(3);
    expect(pickFamilyRound([cat])).toEqual([cat]);
    expect(familyOptions(cat).filter((option) => option.correct).map((option) => option.label)).toEqual(["Briciola"]);
  });

  it("unendo due telefoni la stessa domanda resta una, e la mia versione vince", () => {
    const mine = normalizeFamilyQuiz({ questions: [cat] });
    const theirs = normalizeFamilyQuiz({ questions: [{ ...cat, fact: "altro" }, { ...cat, id: "q2", question: cat.question.toUpperCase() }, { ...cat, id: "q3", question: "Dove ci siamo sposati?" }] });
    const joined = joinFamilyQuiz(mine, theirs);
    expect(joined.questions.map((question) => question.id)).toEqual(["q1", "q3"]);
    expect(joined.questions[0].fact).toBe(cat.fact);
    expect(joinFamilyQuiz(joined, theirs)).toEqual(joined);
  });

  it("un file inventato non riempie il telefono", () => {
    const many = Array.from({ length: 200 }, (_, index) => ({ ...cat, id: `q${index}` }));
    expect(normalizeFamilyQuiz({ questions: [null, 3, { id: "x" }, ...many] }).questions).toHaveLength(MAX_FAMILY_QUESTIONS);
    expect(normalizeFamilyQuiz("x").questions).toEqual([]);
  });
});

describe("storie con la voce di casa", () => {
  const page = { file: "a.m4a", seconds: 12 };
  const reading = { id: "r1", story: "water", reader: " nonna  Rosa ", createdAt: 1, pages: [page, page, page, page] };

  it("i bambini vedono solo le storie complete", () => {
    const voices = normalizeHomeVoices({ readings: [reading, { ...reading, id: "r2", pages: [page, null, page, page] }] });
    expect(voices.readings.map((item) => item.reader)).toEqual(["nonna Rosa", "nonna Rosa"]);
    expect(readingsOf(voices, "water", 4).map((item) => item.id)).toEqual(["r1"]);
    expect(readingsOf(voices, "plaque", 4)).toEqual([]);
    expect(readingsOf(null, "water", 4)).toEqual([]);
  });

  it("nomi di file e storie inventati restano fuori", () => {
    const voices = normalizeHomeVoices({ readings: [{ ...reading, pages: [{ file: "../../db.sqlite", seconds: 1 }, page, page, page] }, { ...reading, id: "r3", story: "inventata" }] });
    expect(voices.readings).toHaveLength(1);
    expect(voices.readings[0].pages[0]).toBeNull();
    expect(normalizeSavedReadings([{ ...reading, pages: [{ audio: "<script>", seconds: 1 }] }])).toEqual([]);
    expect(normalizeSavedReadings(Array.from({ length: 40 }, (_, index) => ({ ...reading, id: `r${index}`, pages: [{ audio: "AAAA", seconds: 99 }] })))).toHaveLength(MAX_HOME_READINGS);
  });
});
