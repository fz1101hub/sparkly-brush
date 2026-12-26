import { contentText } from "@/lib/learning/content";
import type { SupportedLocale } from "@/lib/locale-types";

/**
 * «Quiz del sorriso»: 51 questions (choice, true/false, «di chi è questo dente?» with pictures and
 * «metti in ordine nel tempo»); their texts are in lib/learning/content, one file per language.
 * Every question carries the source a reviewer can check; medical and historical content must be
 * approved by a paediatric dentist before release (see docs/contenuti-da-validare-2026-10-27.md).
 * In the data the correct answer of a choice question is always the first: the screen shuffles them.
 */
export type QuizCategory = "body" | "hygiene" | "food" | "animals" | "history" | "world";

export type ChoiceText = { question: string; answers: readonly [string, string, string]; fact: string };
export type TrueFalseText = { question: string; fact: string };
/** The items in the right order (oldest or first first); the screen shuffles them. */
export type OrderText = { question: string; items: readonly [string, string, string]; fact: string };

/** `level` 1: suitable for 4–6 year olds; 2: for 7–9 year olds. */
type Base = { id: string; category: QuizCategory; level: 1 | 2; source: string };
/** `pictures`: optional pictures for the answers (emoji, same order as the answers). */
type ChoiceMeta = Base & { kind: "choice"; pictures?: readonly [string, string, string] };
type TrueFalseMeta = Base & { kind: "truefalse"; answer: boolean };
type OrderMeta = Base & { kind: "order" };
type QuizMeta = ChoiceMeta | TrueFalseMeta | OrderMeta;

export type QuizQuestion =
  | (ChoiceMeta & { text: Record<SupportedLocale, ChoiceText> })
  | (TrueFalseMeta & { text: Record<SupportedLocale, TrueFalseText> })
  | (OrderMeta & { text: Record<SupportedLocale, OrderText> });

const QUESTIONS = [
  // Body and teeth
  {
    id: "body-enamel",
    category: "body",
    level: 1,
    kind: "truefalse",
    answer: true,
    source: "Anatomia dentale: lo smalto è il tessuto più mineralizzato del corpo.",
  },
  {
    id: "body-baby-teeth",
    category: "body",
    level: 1,
    kind: "choice",
    source: "Dentatura decidua: 20 elementi.",
  },
  {
    id: "body-adult-teeth",
    category: "body",
    level: 2,
    kind: "choice",
    source: "Dentatura permanente: 32 elementi compresi i terzi molari.",
  },
  {
    id: "body-incisors",
    category: "body",
    level: 1,
    kind: "choice",
    source: "Funzione dei gruppi dentari: incisivi, canini, molari.",
  },
  {
    id: "body-six-year-molars",
    category: "body",
    level: 2,
    kind: "truefalse",
    answer: true,
    source: "Eruzione dei primi molari permanenti verso i 6 anni, distalmente ai secondi molari decidui.",
  },
  // Hygiene
  {
    id: "hygiene-twice",
    category: "hygiene",
    level: 1,
    kind: "choice",
    source: "Raccomandazioni di igiene orale: spazzolare almeno due volte al giorno.",
  },
  {
    id: "hygiene-two-minutes",
    category: "hygiene",
    level: 1,
    kind: "choice",
    source: "Raccomandazioni di igiene orale: spazzolata di 2 minuti.",
  },
  {
    id: "hygiene-replace-brush",
    category: "hygiene",
    level: 2,
    kind: "choice",
    source: "Indicazioni dei produttori e delle associazioni dentali: sostituzione ogni 3 mesi circa o prima se usurato.",
  },
  {
    id: "hygiene-tongue",
    category: "hygiene",
    level: 1,
    kind: "truefalse",
    answer: true,
    source: "Igiene orale: pulizia delicata della lingua contro l’alitosi.",
  },
  {
    id: "hygiene-floss",
    category: "hygiene",
    level: 2,
    kind: "choice",
    source: "Igiene interprossimale: filo interdentale tra i denti, con aiuto dell’adulto per i bambini.",
  },
  // Food
  {
    id: "food-cheese",
    category: "food",
    level: 1,
    kind: "choice",
    pictures: ["🧀", "🍬", "🥤"],
    source: "Alimentazione e carie: spuntini senza zuccheri aggiunti.",
  },
  {
    id: "food-plaque-acids",
    category: "food",
    level: 2,
    kind: "truefalse",
    answer: true,
    source: "Eziologia della carie: i batteri della placca fermentano gli zuccheri producendo acidi.",
  },
  {
    id: "food-water",
    category: "food",
    level: 1,
    kind: "truefalse",
    answer: true,
    source: "Indicazioni alimentari: l’acqua come bevanda preferita per i denti.",
  },
  {
    id: "food-frequency",
    category: "food",
    level: 2,
    kind: "choice",
    source: "Eziologia della carie: la frequenza di assunzione degli zuccheri conta più della quantità.",
  },
  {
    id: "food-acidic-drinks",
    category: "food",
    level: 2,
    kind: "truefalse",
    answer: true,
    source: "Erosione dentale da bevande acide.",
  },
  // Animals
  {
    id: "animals-sharks",
    category: "animals",
    level: 1,
    kind: "truefalse",
    answer: true,
    source: "Zoologia: polifiodontia degli squali, denti sostituiti di continuo.",
  },
  {
    id: "animals-beaver",
    category: "animals",
    level: 2,
    kind: "choice",
    source: "Zoologia: lo smalto degli incisivi del castoro contiene ferro (colore arancione).",
  },
  {
    id: "animals-elephant",
    category: "animals",
    level: 1,
    kind: "truefalse",
    answer: true,
    source: "Zoologia: le zanne dell’elefante sono incisivi a crescita continua.",
  },
  {
    id: "animals-chickens",
    category: "animals",
    level: 1,
    kind: "truefalse",
    answer: false,
    source: "Zoologia: gli uccelli moderni non hanno denti; ventriglio e gastroliti.",
  },
  {
    id: "animals-rabbits",
    category: "animals",
    level: 2,
    kind: "truefalse",
    answer: true,
    source: "Zoologia: denti a crescita continua dei lagomorfi.",
  },
  // History
  {
    id: "history-egyptians",
    category: "history",
    level: 1,
    kind: "truefalse",
    answer: true,
    source: "Storia dell’igiene orale: polveri dentifricie nell’antico Egitto (ricette con gusci d’uovo, cenere, mirra).",
  },
  {
    id: "history-china-toothbrush",
    category: "history",
    level: 2,
    kind: "choice",
    source: "Storia dello spazzolino: spazzolino a setole di maiale in Cina, fine XV secolo (1498).",
  },
  {
    id: "history-fauchard",
    category: "history",
    level: 2,
    kind: "choice",
    source: "Storia dell’odontoiatria: Pierre Fauchard, «Le Chirurgien Dentiste» (1728).",
  },
  {
    id: "history-washington",
    category: "history",
    level: 2,
    kind: "truefalse",
    answer: false,
    source: "Storia: le protesi di George Washington (avorio, metallo, denti umani e animali), non legno.",
  },
  {
    id: "history-addis",
    category: "history",
    level: 2,
    kind: "choice",
    source: "Storia dello spazzolino: William Addis, Inghilterra, circa 1780 (aneddoto della prigione).",
  },
  // The world
  {
    id: "world-ratoncito-perez",
    category: "world",
    level: 1,
    kind: "choice",
    source: "Tradizioni: Ratoncito Pérez (Spagna e America Latina).",
  },
  {
    id: "world-petite-souris",
    category: "world",
    level: 1,
    kind: "choice",
    source: "Tradizioni: la petite souris (Francia, Belgio).",
  },
  {
    id: "world-tooth-fairy",
    category: "world",
    level: 1,
    kind: "choice",
    source: "Tradizioni: Tooth Fairy (paesi anglofoni).",
  },
  {
    id: "world-roof",
    category: "world",
    level: 2,
    kind: "truefalse",
    answer: true,
    source: "Tradizioni: lancio dei denti da latte sul tetto o verso terra (Giappone, Corea, Cina, Vietnam).",
  },
  {
    id: "world-oral-health-day",
    category: "world",
    level: 2,
    kind: "choice",
    source: "FDI World Dental Federation: World Oral Health Day, 20 marzo.",
  },
  // «Di chi è questo dente?»: the tooth is described in words, the animals answer in pictures.
  {
    id: "whose-shark",
    category: "animals",
    level: 1,
    kind: "choice",
    pictures: ["🦈", "🐄", "🐇"],
    source: "Zoologia: i denti degli squali sono disposti in file di ricambio che avanzano (polifiodontia).",
  },
  {
    id: "whose-child",
    category: "animals",
    level: 1,
    kind: "choice",
    pictures: ["🧒", "🦈", "🐄"],
    source: "Dentatura decidua: 20 elementi; la permuta inizia verso i 6 anni.",
  },
  {
    id: "whose-cow",
    category: "animals",
    level: 2,
    kind: "choice",
    pictures: ["🐄", "🦈", "🐍"],
    source: "Zoologia: i bovini non hanno incisivi superiori (cuscinetto dentale) e hanno molari piatti per ruminare.",
  },
  {
    id: "whose-snake",
    category: "animals",
    level: 2,
    kind: "choice",
    pictures: ["🐍", "🐇", "🐄"],
    source: "Zoologia: le zanne dei serpenti velenosi sono scanalate o cave (per esempio nelle vipere).",
  },
  {
    id: "whose-crocodile",
    category: "animals",
    level: 2,
    kind: "choice",
    pictures: ["🐊", "🐘", "🐴"],
    source: "Zoologia: negli alligatori ogni dente può essere sostituito fino a circa 50 volte (Wu et al., PNAS 2013).",
  },
  // «Metti in ordine nel tempo»: the items are listed in the right order, the screen shuffles them.
  {
    id: "order-evening",
    category: "hygiene",
    level: 1,
    kind: "order",
    source: "Igiene orale pediatrica: spazzolare prima di dormire e poi bere solo acqua.",
  },
  {
    id: "order-growing-up",
    category: "body",
    level: 1,
    kind: "order",
    source: "Cronologia dell’eruzione: primo dente deciduo verso i 6 mesi, prima permuta verso i 6 anni, terzi molari tra 17 e 25 anni.",
  },
  {
    id: "order-toothbrush",
    category: "history",
    level: 2,
    kind: "order",
    source: "Storia dell’igiene orale: polveri dentifricie egizie; spazzolino a setole in Cina (1498); primi spazzolini elettrici in commercio negli anni Cinquanta (Svizzera, 1954).",
  },
  {
    id: "order-dentistry",
    category: "history",
    level: 2,
    kind: "order",
    source: "Pierre Fauchard, «Le Chirurgien Dentiste» (1728); William Addis, circa 1780; FDI World Oral Health Day dal 2007 (il 20 marzo dal 2013).",
  },
  // Second set
  {
    id: "body-saliva",
    category: "body",
    level: 2,
    kind: "truefalse",
    answer: true,
    source: "Saliva: detersione, effetto tampone sugli acidi e remineralizzazione dello smalto (American Dental Association, Saliva).",
  },
  {
    id: "body-root",
    category: "body",
    level: 2,
    kind: "choice",
    source: "Anatomia dentale: la radice è inserita nell’osso alveolare, sotto la gengiva.",
  },
  {
    id: "hygiene-pea",
    category: "hygiene",
    level: 1,
    kind: "choice",
    source: "American Dental Association e AAPD: dai 3 ai 6 anni dentifricio al fluoro in quantità pari a un pisello.",
  },
  {
    id: "hygiene-spit",
    category: "hygiene",
    level: 2,
    kind: "truefalse",
    answer: true,
    source: "NHS, How to keep your teeth clean: sputare il dentifricio e non risciacquare subito, per non portare via il fluoro.",
  },
  {
    id: "hygiene-gentle",
    category: "hygiene",
    level: 1,
    kind: "choice",
    source: "American Dental Association: spazzolare con movimenti delicati tutte le superfici dei denti.",
  },
  {
    id: "food-after-brushing",
    category: "food",
    level: 1,
    kind: "truefalse",
    answer: true,
    source: "NHS e società di odontoiatria pediatrica: dopo lo spazzolino della sera solo acqua; di notte il flusso di saliva diminuisce.",
  },
  {
    id: "animals-snail",
    category: "animals",
    level: 2,
    kind: "truefalse",
    answer: true,
    source: "Zoologia: radula dei gasteropodi, con migliaia di denticoli.",
  },
  {
    id: "animals-narwhal",
    category: "animals",
    level: 2,
    kind: "choice",
    source: "Zoologia: la zanna del narvalo è un canino che cresce a spirale, lungo fino a circa 2,5–3 metri.",
  },
  {
    id: "animals-blue-whale",
    category: "animals",
    level: 1,
    kind: "truefalse",
    answer: false,
    source: "Zoologia: i misticeti (come la balenottera azzurra) hanno fanoni e si nutrono soprattutto di krill.",
  },
  {
    id: "history-nylon",
    category: "history",
    level: 2,
    kind: "choice",
    source: "Library of Congress, Who invented the toothbrush: setole di nylon dal 1938 (DuPont).",
  },
  {
    id: "world-astronauts",
    category: "world",
    level: 1,
    kind: "truefalse",
    answer: true,
    source: "NASA ed ESA: igiene orale degli astronauti sulla Stazione spaziale internazionale.",
  },
  {
    id: "order-brushing",
    category: "hygiene",
    level: 1,
    kind: "order",
    source: "Sequenza della spazzolata: dentifricio, due minuti, sputare.",
  },
] as const satisfies readonly QuizMeta[];

type Question = (typeof QUESTIONS)[number];
/** What a language file must hold: a text of the right shape for every question. */
export type QuizTexts = {
  choice: Record<Extract<Question, { kind: "choice" }>["id"], ChoiceText>;
  truefalse: Record<Extract<Question, { kind: "truefalse" }>["id"], TrueFalseText>;
  order: Record<Extract<Question, { kind: "order" }>["id"], OrderText>;
};

export const QUIZ_QUESTIONS: readonly QuizQuestion[] = QUESTIONS.map((question): QuizQuestion => {
  switch (question.kind) {
    case "choice":
      return { ...question, text: contentText((pack) => pack.quiz.choice[question.id]) };
    case "truefalse":
      return { ...question, text: contentText((pack) => pack.quiz.truefalse[question.id]) };
    case "order":
      return { ...question, text: contentText((pack) => pack.quiz.order[question.id]) };
  }
});
