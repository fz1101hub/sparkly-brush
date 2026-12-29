import { isBirthday } from "@/lib/birthday";
import { addDays, localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import type { VisitGift } from "@/lib/creature-visits";
import type { Extras } from "@/lib/extras";
import type { TranslationKey, TranslationParams } from "@/lib/i18n";
import { contentText } from "@/lib/learning/content";
import { escapeHtml } from "@/lib/reports";
import { bookletFontSize } from "@/lib/story-booklet";
import type { VillageState } from "@/lib/village";
import { isSummaryTime, previousWeekStart, weekNumber, weekStart } from "@/lib/weekly";
import { stopsBetween, tourOver, type TourStopId } from "@/lib/world-tour";

/**
 * «Il giornale del villaggio»: one page a week, out on Sunday evening, with headlines made from what
 * really happened. Nothing is saved: it is written again from the data each time. Only what was
 * done is news, never what was missed.
 */
export const STORY_IDS = [
  "birthday", "lost", "grown", "dentist", "tourEnd", "hunt", "boss", "visitor", "tour", "evenings", "perfect", "challenge", "riddles", "brushings", "quiet",
] as const;
export type StoryId = (typeof STORY_IDS)[number];
export const STORY_EMOJI: Record<StoryId, string> = {
  birthday: "🎂", lost: "🦷", grown: "🌱", dentist: "🏅", tourEnd: "🌍", hunt: "🗺️", boss: "👾", visitor: "🎁", tour: "✈️", evenings: "🌙", perfect: "🌟", challenge: "🏆", riddles: "🧩", brushings: "🪥", quiet: "🍃",
};
/** `day`: when it happened, if it was on one day. */
export type PaperStory = { id: StoryId; count: number; day?: string; visitor?: { name: string; gift: VisitGift }; city?: TourStopId };

/** The first is the headline; with more than these the page would not be read to the end. */
export const MAX_STORIES = 5;
/** How far back an older number can be read: the recent history covers them all. */
export const PAPER_WEEKS = 4;
const PERFECT_DAYS = 3;
const WEEK_DAYS = 7;

export type PaperFacts = {
  extras: Pick<Extras, "birthday" | "dentalRecords" | "tour" | "hunt" | "bossWins" | "visits" | "challengeWins" | "riddleWins">;
  teeth: Pick<VillageState, "lostTeeth" | "grownTeeth">;
  /** The brushings of these weeks at least (`brushingMoments`). */
  moments: ReadonlySet<string>;
  /** The day the boss of a beaten week fell, when it is known. */
  bossDay: (week: string) => string | null;
};

/** `week`: its Monday, as a day key. Empty when nothing is known of that week. */
export function paperStories(week: string, { extras, teeth, moments, bossDay }: PaperFacts): PaperStory[] {
  const last = addDays(week, WEEK_DAYS - 1);
  const inWeek = (day: string | null) => day !== null && day >= week && day <= last;
  const days = Array.from({ length: WEEK_DAYS }, (_, index) => addDays(week, index));
  const done = [...moments].filter((moment) => inWeek(moment.slice(0, 10)));
  const evenings = days.filter((day) => moments.has(`${day} evening`)).length;
  const perfect = days.filter((day) => moments.has(`${day} evening`) && moments.has(`${day} morning`)).length;
  const stops = extras.tour ? stopsBetween(extras.tour, week, last) : [];
  const ended = extras.tour !== null && tourOver(extras.tour) && inWeek(extras.tour.moments[extras.tour.moments.length - 1].slice(0, 10));
  const visitor = extras.visits.filter((visit) => inWeek(visit.arrivedOn)).pop();
  const count = (list: readonly string[]) => list.filter(inWeek).length;
  const counts: Record<StoryId, number> = {
    birthday: days.some((day) => isBirthday(extras.birthday, day)) ? 1 : 0,
    lost: teeth.lostTeeth.filter((tooth) => inWeek(tooth.day)).length,
    grown: teeth.grownTeeth.filter((tooth) => inWeek(tooth.day)).length,
    dentist: extras.dentalRecords.some((record) => record.kind === "visit" && inWeek(record.day)) ? 1 : 0,
    tourEnd: ended ? 1 : 0,
    hunt: extras.hunt !== null && inWeek(extras.hunt.foundOn) ? 1 : 0,
    boss: extras.bossWins.includes(week) ? 1 : 0,
    visitor: visitor ? 1 : 0,
    tour: ended ? 0 : stops.length,
    evenings: evenings === WEEK_DAYS ? evenings : 0,
    // Seven perfect evenings are already told.
    perfect: perfect >= PERFECT_DAYS && evenings < WEEK_DAYS ? perfect : 0,
    challenge: extras.challengeWins.includes(week) ? 1 : 0,
    riddles: count(extras.riddleWins),
    brushings: done.length,
    quiet: 0,
  };
  const firstOf = (list: readonly (string | null)[]) => list.filter((day): day is string => inWeek(day)).sort()[0];
  const on: Partial<Record<StoryId, string | null | undefined>> = {
    birthday: days.find((day) => isBirthday(extras.birthday, day)),
    lost: firstOf(teeth.lostTeeth.map((tooth) => tooth.day)),
    grown: firstOf(teeth.grownTeeth.map((tooth) => tooth.day)),
    dentist: firstOf(extras.dentalRecords.filter((record) => record.kind === "visit").map((record) => record.day)),
    hunt: extras.hunt?.foundOn,
    boss: counts.boss ? bossDay(week) : null,
    visitor: visitor?.arrivedOn,
  };
  const stories = STORY_IDS.filter((id) => counts[id] > 0).map((id): PaperStory => ({
    id,
    count: counts[id],
    ...(on[id] ? { day: on[id]! } : {}),
    ...(id === "visitor" ? { visitor: { name: visitor!.name, gift: visitor!.gift } } : {}),
    ...(id === "tour" ? { city: stops[stops.length - 1].id } : {}),
  }));
  return stories.slice(0, MAX_STORIES);
}

/** The Mondays of the numbers already out, the latest first; this week's comes out on Sunday evening. */
export function paperWeeks(now: number): string[] {
  let start = isSummaryTime(now) ? weekStart(now) : previousWeekStart(weekStart(now));
  return Array.from({ length: PAPER_WEEKS }, () => {
    const week = localDateKey(start);
    start = previousWeekStart(start);
    return week;
  });
}

/** Today shows the way to it on Sunday evening and on Monday. */
export const paperIsNew = (now: number) => isSummaryTime(now) || new Date(now).getDay() === 1;

export const PAPER_WEATHER = contentText((pack) => pack.paperWeather);
export const PAPER_ADS = contentText((pack) => pack.paperAds);
/** The weather and the small ad, others every week: the same for the whole family. */
export function paperCorners(week: string, weather: readonly string[], ads: readonly string[]): { weather: string; ad: string } {
  const number = Math.abs(weekNumber(parseLocalDateKey(week).getTime()));
  // Six and seven: the same pair comes back after forty-two weeks.
  return { weather: weather[number % weather.length], ad: ads[number % ads.length] };
}

type Translate = (key: TranslationKey, params?: TranslationParams) => string;
export type PaperNames = { child: string; creature: string; collector: string; monster: string; city: (id: TourStopId) => string; weekday: (day: string) => string };
export type PrintedStory = { id: StoryId; emoji: string; title: string; text: string };

export function printedStories(stories: readonly PaperStory[], names: PaperNames, t: Translate): PrintedStory[] {
  const told: readonly PaperStory[] = stories.length ? stories : [{ id: "quiet", count: 0 }];
  return told.map(({ id, count, day, visitor, city }) => {
    // Without the child's name the party is told in another way.
    const key = id === "birthday" && !names.child ? "birthdayAlone" : id;
    const params = {
      count,
      child: names.child,
      creature: names.creature,
      collector: names.collector,
      monster: names.monster,
      name: visitor?.name ?? "",
      gift: visitor ? t(`visits.gift.${visitor.gift}`) : "",
      city: city ? names.city(city) : "",
    };
    const text = t(`paper.${key}.text` as TranslationKey, params);
    // The day comes first, as in the real ones: «MARTEDÌ · …»
    return { id, emoji: STORY_EMOJI[id], title: t(`paper.${key}.title` as TranslationKey, params), text: day ? `${names.weekday(day).toUpperCase()} · ${text}` : text };
  });
}

export type PaperPage = { name: string; week: string; editor: string; stories: readonly PrintedStory[]; weatherTitle: string; weather: string; adTitle: string; ad: string };

/** One A4 page, with the measures that follow the page as in the booklet of the stories. */
export function paperHtml(paper: PaperPage, picture: string, direction: string, unit: "pt" | "page"): string {
  const u = (points: number) => `calc(var(--u)*${points})`;
  const at = (left: number, top: number, width: number, height: number) => `inset-inline-start:${u(left)};top:${u(top)};width:${u(width)};height:${u(height)}`;
  const [first, ...others] = paper.stories;
  // Two columns under the headline; an odd one at the end takes the whole width.
  const column = 245;
  const rows = Math.ceil(others.length / 2);
  const height = rows ? Math.min(150, (300 - (rows - 1) * 14) / rows) : 0;
  const small = others.map((story, index) => {
    const wide = index === others.length - 1 && index % 2 === 0;
    const width = wide ? 505 : column;
    return `<div class="story" style="${at(45 + (index % 2) * (column + 15), 400 + Math.floor(index / 2) * (height + 14), width, height)}">
      <div class="title" style="font-size:${u(bookletFontSize(`${story.emoji} ${story.title}`, 17, 44, 0.62, width - 20))}">${story.emoji} ${escapeHtml(story.title)}</div>
      <div style="font-size:${u(bookletFontSize(story.text, 13, height - 66, undefined, width - 20))}">${escapeHtml(story.text)}</div></div>`;
  }).join("");
  const corner = (left: number, title: string, text: string) => `<div class="corner" style="${at(left, 720, column, 84)}"><b style="font-size:${u(12)}">${escapeHtml(title)}</b>
    <div style="font-size:${u(bookletFontSize(text, 12, 48, undefined, column - 20))}">${escapeHtml(text)}</div></div>`;
  return `<!doctype html><html dir="${direction === "rtl" ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(paper.name)}</title><style>
  @page { size: A4 portrait; margin: 0; }
  :root { --u: ${unit === "pt" ? "1pt" : "max(1.248px, calc(100vw / 595))"}; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #17213A; font-family: Georgia, "Noto Serif", "Times New Roman", serif; line-height: 1.35; -webkit-text-size-adjust: 100%; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { position: relative; width: ${u(595)}; height: ${u(840)}; overflow: hidden; }
  .page > * { position: absolute; overflow-wrap: anywhere; overflow: hidden; }
  .name { text-align: center; font-weight: 700; border-bottom: ${u(3)} double #17213A; display: flex; align-items: center; justify-content: center; }
  .line { display: flex; justify-content: space-between; gap: ${u(12)}; font-size: ${u(11)}; border-bottom: ${u(1)} solid #17213A; }
  .title { font-weight: 700; line-height: 1.2; margin-bottom: ${u(5)}; }
  .story { border-top: ${u(1)} solid #7C88A3; padding: ${u(8)} ${u(10)} 0; }
  .corner { border: ${u(1.2)} solid #17213A; border-radius: ${u(8)}; padding: ${u(8)} ${u(10)}; background: #F6F1E1; }
  img { object-fit: contain; }
</style></head><body><div class="page">
  <div class="name" style="${at(45, 34, 505, 62)};font-size:${u(bookletFontSize(paper.name, 36, 56, 0.6, 500))}">${escapeHtml(paper.name)}</div>
  <div class="line" style="${at(45, 102, 505, 22)}"><span>${escapeHtml(paper.week)}</span><span>${escapeHtml(paper.editor)}</span></div>
  <div style="${at(45, 140, 330, 240)}"><div class="title" style="font-size:${u(bookletFontSize(first.title, 34, 124, 0.62, 330))}">${escapeHtml(first.title)}</div>
    <div style="font-size:${u(bookletFontSize(first.text, 17, 104, undefined, 330))}">${escapeHtml(first.text)}</div></div>
  <img alt="" src="${escapeHtml(picture)}" style="${at(390, 150, 160, 160)}"><div style="${at(390, 316, 160, 56)};font-size:${u(40)};text-align:center;line-height:1.3">${first.emoji}</div>
  ${small}${corner(45, paper.weatherTitle, paper.weather)}${corner(305, paper.adTitle, paper.ad)}
</div></body></html>`;
}
