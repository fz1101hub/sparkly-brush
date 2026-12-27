import { cleanLine } from "@/lib/dental-notes";
import { createFamilyRecord } from "@/lib/family-record";
import { QUIZ_ROUND_SIZE, type QuizOption } from "@/lib/learning/quiz";
import { shuffle } from "@/lib/learning/shuffle";

/**
 * «Il quiz di casa»: questions the parents write, played inside the smile quiz by all the
 * children. One record for the family, on this phone and in the family backup.
 */
export const MAX_FAMILY_QUESTIONS = 60;
export const MAX_FAMILY_QUESTION = 140;
export const MAX_FAMILY_ANSWER = 60;
export const MAX_FAMILY_FACT = 200;

/** `answers`: the right one first, then one or two wrong ones. */
export type FamilyQuestion = { id: string; question: string; answers: string[]; fact: string };
export type FamilyQuiz = { version: 1; questions: FamilyQuestion[] };

const same = (first: string, second: string) => first.toLocaleLowerCase() === second.toLocaleLowerCase();

/** null: something is missing, or two answers say the same. */
export function cleanQuestion(raw: { id: string; question: unknown; answers: unknown; fact?: unknown }): FamilyQuestion | null {
  const question = cleanLine(raw.question, MAX_FAMILY_QUESTION);
  const answers = (Array.isArray(raw.answers) ? raw.answers : []).slice(0, 3).map((answer) => cleanLine(answer, MAX_FAMILY_ANSWER));
  const [right, ...wrong] = answers;
  const others = wrong.filter(Boolean);
  const all = [right, ...others];
  if (!question || !right || !others.length || all.some((answer, index) => all.findIndex((other) => same(other, answer)) !== index)) return null;
  return { id: raw.id, question, answers: all, fact: cleanLine(raw.fact, MAX_FAMILY_FACT) };
}

/** Every field is there but two answers are the same: worth a message, unlike a form half filled. */
export function answersRepeated(answers: readonly string[]): boolean {
  const written = answers.map((answer) => cleanLine(answer, MAX_FAMILY_ANSWER)).filter(Boolean);
  return written.some((answer, index) => written.findIndex((other) => same(other, answer)) !== index);
}

export function normalizeFamilyQuiz(raw: unknown): FamilyQuiz {
  const list = (raw as Partial<FamilyQuiz> | null)?.questions;
  const questions = new Map<string, FamilyQuestion>();
  for (const item of Array.isArray(list) ? list : []) {
    const clean = item && typeof item.id === "string" && item.id.length > 0 && item.id.length <= 40 ? cleanQuestion(item) : null;
    if (clean && questions.size < MAX_FAMILY_QUESTIONS) questions.set(clean.id, clean);
  }
  return { version: 1, questions: [...questions.values()] };
}

export const familyQuizRecord = createFamilyRecord("brushlings.family-quiz.v1", normalizeFamilyQuiz);

export const newQuestions = (mine: FamilyQuiz, theirs: FamilyQuiz): FamilyQuestion[] =>
  theirs.questions.filter((question) => !mine.questions.some((item) => item.id === question.id || same(item.question, question.question)));

/** From a family file: the questions missing here are added; the ones here stay as they are. */
export const joinFamilyQuiz = (mine: FamilyQuiz, theirs: FamilyQuiz): FamilyQuiz =>
  normalizeFamilyQuiz({ questions: [...mine.questions, ...newQuestions(mine, theirs)] });

export const pickFamilyRound = (questions: readonly FamilyQuestion[], random: () => number = Math.random) => shuffle(questions, random).slice(0, QUIZ_ROUND_SIZE);

export const familyOptions = (question: FamilyQuestion, random: () => number = Math.random): QuizOption[] =>
  shuffle(question.answers.map((label, index) => ({ key: String(index), label, correct: index === 0 })), random);
