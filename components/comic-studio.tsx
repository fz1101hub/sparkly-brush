import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ComicPanel } from "@/components/comic-panel";
import { DesignText as Text } from "@/components/design-text";
import { DraftInput } from "@/components/draft-input";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrushling } from "@/contexts/brushling-context";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { getBrushling, getEvolution, getEvolutionIndex, isBrushlingId, localizeBrushling } from "@/lib/brushlings";
import { comicSheetHtml } from "@/lib/comic-sheet";
import {
  COMIC_FACES, COMIC_IDEAS, COMIC_PLACES, COMIC_PROPS, COMIC_TEXTS, comicFromIdea, DRAWN_ROLES, emptyComic, FACE_EMOJI, MAX_COMIC_TITLE, MAX_COMIC_WORDS, MAX_COMICS,
  titleOf, voiceOf, wordsOf, type Comic, type ComicActor, type ComicCast, type ComicFace, type ComicPanel as Panel, type ComicPlace, type ComicProp, type ComicSide,
} from "@/lib/comics";
import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { newNoteId } from "@/lib/dental-notes";
import { confirmDestructive } from "@/lib/dialogs";
import { monsterUri } from "@/lib/drawn-monster";
import { collectorEmoji } from "@/lib/mouse-post";
import { canSharePostcard, sharePostcard } from "@/lib/postcard-capture";
import { canSharePdf, printSheet, shareSheet } from "@/lib/print";
import { ROLE_VOICE } from "@/lib/puppet-theatre";
import { speakLines, stopSpeaking } from "@/lib/speech";

const STORY_VOICE = { pitch: 1, rate: 0.9 };
const NOBODY = "nobody";

/** «Il fumetto della creatura»: the comics made so far, and the one being drawn. */
export function ComicStudio() {
  const { extras, ready } = useExtras();
  const [open, setOpen] = useState<string | null>(null);
  if (!ready) return null;
  const comic = extras.comics.find((item) => item.id === open);
  return comic ? <ComicDesk key={comic.id} comic={comic} onClose={() => setOpen(null)} /> : <ComicShelf onOpen={setOpen} />;
}

function ComicShelf({ onOpen }: { onOpen: (id: string) => void }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale, formatDate } = useI18n();
  const { extras, apply } = useExtras();
  const { selected, stats: { level } } = useBrushling();
  const today = localDateKey(useCurrentDayTimestamp());
  const full = extras.comics.length >= MAX_COMICS;
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const start = (make: (cast: ComicCast, id: string, day: string) => Comic) => {
    const comic = make({ hero: { who: selected.id, stage: getEvolutionIndex(selected, level) }, collector: collectorEmoji(locale) === "🧚" ? "fairy" : "mouse" }, newNoteId(), today);
    runAction(apply((previous) => ({ ...previous, comics: [...previous.comics, comic] })).then(() => onOpen(comic.id)));
  };
  return (
    <>
      <Text style={body}>{t("comic.text")}</Text>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("comic.new")}</Text>
        {full ? <Text testID="comic-full" style={body}>{t("comic.full", { max: MAX_COMICS })}</Text> : (
          <>
            <Text style={body}>{t("comic.newText")}</Text>
            {COMIC_IDEAS.map((idea) => <VillageButton key={idea} testID={`comic-idea-${idea}`} secondary label={COMIC_TEXTS[locale][idea].title} onPress={() => start((...given) => comicFromIdea(idea, ...given))} />)}
            <VillageButton testID="comic-empty" icon="edit" label={t("comic.empty")} onPress={() => start(emptyComic)} />
          </>
        )}
      </VillageCard>
      {extras.comics.length ? (
        <VillageCard>
          <Text accessibilityRole="header" style={title}>{t("comic.yours")}</Text>
          {[...extras.comics].reverse().map((comic) => {
            const name = titleOf(comic, COMIC_TEXTS[locale]) || t("comic.untitled");
            const day = formatDate(parseLocalDateKey(comic.madeOn), { day: "numeric", month: "long" });
            return <VillageButton key={comic.id} testID="comic-open" secondary icon="menu-book" label={`${name} · ${day}`} onPress={() => onOpen(comic.id)} />;
          })}
        </VillageCard>
      ) : null}
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("comic.note")}</Text>
    </>
  );
}

/** What everyone is called here: the names given by the child come first. */
function useActorName() {
  const { t } = useI18n();
  const { extras } = useExtras();
  const { stats: { level } } = useBrushling();
  return (who: ComicActor["who"]): string => {
    if (who === "monster") return extras.monster?.name || t("square.bossTitle");
    if (!isBrushlingId(who)) return t(`comic.${who}`);
    return extras.creatureNames[who] ?? getEvolution(localizeBrushling(getBrushling(who), t), level).name;
  };
}

function ComicDesk({ comic, onClose }: { comic: Comic; onClose: () => void }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale } = useI18n();
  const { extras, apply } = useExtras();
  const { requireParent } = useParentGate();
  const child = useChildName();
  const nameOf = useActorName();
  const [mode, setMode] = useState<"draw" | "read">("draw");
  const [width, setWidth] = useState(0);
  const strip = useRef<View>(null);
  useFocusEffect(useCallback(() => stopSpeaking, []));
  const texts = COMIC_TEXTS[locale];
  const words = comic.panels.map((panel, index) => wordsOf(panel, index, texts));
  const title = titleOf(comic, texts);
  const name = title || t("comic.title");
  const by = child ? t("comic.by", { name: child }) : "";
  const monster = extras.monster ? monsterUri(extras.monster) : null;
  const change = (update: (comic: Comic) => Comic) => runAction(apply((previous) => ({ ...previous, comics: previous.comics.map((item) => (item.id === comic.id ? update(item) : item)) })));
  // Who listens to the screen hears the picture too: where, who with which face, and the words.
  const described = ({ place, left, right }: Panel) => [
    t(`comic.place.${place}`),
    ...[left, right].flatMap((actor) => (actor ? [actor.who === "monster" && monster ? nameOf(actor.who) : `${nameOf(actor.who)}: ${t(`comic.face.${actor.face}`)}`] : [])),
  ];
  const picture = (index: number, size: number) => (
    <ComicPanel
      key={index}
      testID={`comic-panel-${index + 1}`}
      panel={comic.panels[index]}
      words={words[index]}
      width={size}
      monster={monster}
      label={[t("comic.panel", { number: index + 1 }), ...described(comic.panels[index]), words[index]].filter(Boolean).join(". ")}
    />
  );
  const sheet = () => comicSheetHtml(comic.panels, { title, by, words, monster }, t("print.direction"), canSharePdf ? "page" : "pt");
  const aloud = () => speakLines(comic.panels.flatMap((panel, index) => {
    const voice = voiceOf(panel);
    return words[index] ? [{ text: words[index], voice: voice === "story" ? STORY_VOICE : ROLE_VOICE[voice] }] : [];
  }), locale);
  const remove = () => requireParent(() => confirmDestructive({
    title: t("comic.removeTitle"),
    message: t("comic.removeText", { title: name }),
    cancelLabel: t("common.cancel"),
    confirmLabel: t("common.delete"),
    onConfirm: () => runAction(apply((previous) => ({ ...previous, comics: previous.comics.filter((item) => item.id !== comic.id) }))),
  }));
  return (
    <>
      <VillageButton testID="comic-close" secondary icon="arrow-back" label={t("comic.all")} onPress={onClose} />
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <ChoiceChips<"draw" | "read">
          label={t("comic.title")}
          testIDPrefix="comic-mode"
          value={mode}
          onChange={(value) => {
            stopSpeaking();
            setMode(value);
          }}
          options={[{ value: "draw", label: t("comic.draw") }, { value: "read", label: t("comic.read") }]}
        />
      </View>
      {mode === "draw" ? (
        <PanelDesk comic={comic} words={words} title={title} change={change} picture={(index) => (width ? picture(index, width) : null)} />
      ) : (
        <>
          {width ? (
            <View ref={strip} collapsable={false} testID="comic-strip" style={styles.strip}>
              {title ? <Text accessibilityRole="header" style={styles.name}>{title}</Text> : null}
              {comic.panels.map((_, index) => picture(index, width - 2 * STRIP_EDGE))}
              {by ? <Text style={styles.by}>{by}</Text> : null}
            </View>
          ) : null}
          <VillageButton testID="comic-listen" icon="volume-up" label={t("paper.listen")} disabled={!words.some(Boolean)} onPress={aloud} />
          {canSharePostcard ? <VillageButton testID="comic-share" secondary icon="share" label={t("comic.share")} onPress={() => requireParent(() => runAction(sharePostcard(strip, name)))} /> : null}
          <VillageButton testID="comic-print" secondary icon="print" label={t("comic.print")} onPress={() => runAction(printSheet(sheet()))} />
          {canSharePdf ? <VillageButton testID="comic-pdf" secondary icon="picture-as-pdf" label={t("storyBook.pdf")} accessibilityLabel={`${t("storyBook.pdf")}: ${name}`} onPress={() => requireParent(() => runAction(shareSheet(sheet(), `${t("comic.fileName")}.pdf`, name)))} /> : null}
          <VillageButton testID="comic-remove" secondary icon="delete-outline" label={t("common.delete")} accessibilityLabel={`${t("common.delete")}: ${name}`} onPress={remove} />
          <Text style={[villageStyles.small, { color: colors.muted }]}>{t("comic.note")}</Text>
        </>
      )}
    </>
  );
}

const TOOLS = ["words", "where", "left", "right", "prop", "name"] as const;
type Tool = (typeof TOOLS)[number];

/** One picture at a time and, right under it, one thing to change at a time: the picture stays in sight. */
function PanelDesk({ comic, words, title, change, picture }: {
  comic: Comic;
  words: readonly string[];
  title: string;
  change: (update: (comic: Comic) => Comic) => void;
  picture: (index: number) => React.ReactNode;
}) {
  const colors = useColors();
  const { t, locale } = useI18n();
  const { extras } = useExtras();
  const nameOf = useActorName();
  const { selected, stats: { level, unlockedIds } } = useBrushling();
  const [index, setIndex] = useState(0);
  const [tool, setTool] = useState<Tool>("words");
  // A ready line takes the place of what is in the box: the box starts again from it.
  const [picked, setPicked] = useState(0);
  const panel = comic.panels[index];
  const heading = [villageStyles.body, styles.heading, { color: colors.foreground }];
  const input = [styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }];
  const setPanel = (at: number, update: (panel: Panel) => Panel) => change((previous) => ({ ...previous, panels: previous.panels.map((item, position) => (position === at ? update(item) : item)) }));
  // The creatures this child has met, their own first; one already in the picture stays in the list.
  const met = [...new Set([selected.id, ...unlockedIds])];
  const side = (which: ComicSide) => {
    const actor = panel[which];
    const cast = [...new Set([...met, ...(actor ? [actor.who] : []), ...DRAWN_ROLES])];
    const label = t(`comic.${which}`);
    return (
      <VillageCard key={which}>
        <ChoiceChips<string>
          label={label}
          testIDPrefix={`comic-${which}`}
          value={actor?.who ?? NOBODY}
          onChange={(who) => setPanel(index, (previous) => ({
            ...previous,
            [which]: who === NOBODY ? null : { who: who as ComicActor["who"], stage: isBrushlingId(who) ? getEvolutionIndex(getBrushling(who), level) : 0, face: previous[which]?.face ?? "happy" },
          }))}
          options={[{ value: NOBODY, label: t("comic.nobody") }, ...cast.map((who) => ({ value: who as string, label: nameOf(who) }))]}
        />
        {actor && !(actor.who === "monster" && extras.monster) ? (
          <ChoiceChips<ComicFace>
            label={t("comic.faceOf", { name: nameOf(actor.who) })}
            testIDPrefix={`comic-${which}-face`}
            value={actor.face}
            onChange={(face) => setPanel(index, (previous) => ({ ...previous, [which]: previous[which] && { ...previous[which], face } }))}
            options={COMIC_FACES.map((face) => ({ value: face, label: `${FACE_EMOJI[face]} ${t(`comic.face.${face}`)}` }))}
          />
        ) : null}
      </VillageCard>
    );
  };
  const speakers = [
    ...(["left", "right"] as const).flatMap((which) => (panel[which] ? [{ value: which, label: nameOf(panel[which].who) + (panel.left?.who === panel.right?.who ? ` (${t(`comic.${which}`)})` : "") }] : [])),
    { value: "story" as const, label: t("comic.story") },
  ];
  return (
    <>
      <ChoiceChips<number> label={t("comic.which")} testIDPrefix="comic-number" value={index} onChange={setIndex} options={comic.panels.map((_, position) => ({ value: position, label: String(position + 1) }))} />
      {picture(index)}
      <ChoiceChips<Tool> label={t("comic.draw")} testIDPrefix="comic-tool" value={tool} onChange={setTool} options={TOOLS.map((value) => ({ value, label: t(`comic.${value}`) }))} />
      {tool === "words" ? (
        <VillageCard>
          <Text accessibilityRole="header" style={heading}>{t("comic.who")}</Text>
          <ChoiceChips<Panel["speaker"]> label={t("comic.who")} testIDPrefix="comic-speaker" value={speakers.some(({ value }) => value === panel.speaker) ? panel.speaker : "story"} onChange={(speaker) => setPanel(index, (previous) => ({ ...previous, speaker }))} options={speakers} />
          <DraftInput
            key={`${index}-${picked}`}
            testID="comic-line"
            accessibilityLabel={t("comic.words")}
            placeholder={t("comic.write")}
            placeholderTextColor={colors.muted}
            value={words[index]}
            maxLength={MAX_COMIC_WORDS}
            onSave={(text) => setPanel(index, (previous) => ({ ...previous, words: { text } }))}
            style={input}
          />
          <Text style={[villageStyles.small, { color: colors.muted }]}>{t("comic.readyLines")}</Text>
          {COMIC_IDEAS.map((idea) => (
            <VillageButton
              key={idea}
              testID={`comic-ready-${idea}`}
              secondary
              label={COMIC_TEXTS[locale][idea].lines[index]}
              onPress={() => {
                setPicked((count) => count + 1);
                setPanel(index, (previous) => ({ ...previous, words: { ready: idea } }));
              }}
            />
          ))}
        </VillageCard>
      ) : null}
      {tool === "where" ? (
        <VillageCard>
          <ChoiceChips<ComicPlace> label={t("comic.where")} testIDPrefix="comic-place" value={panel.place} onChange={(place) => setPanel(index, (previous) => ({ ...previous, place }))} options={COMIC_PLACES.map((place) => ({ value: place, label: t(`comic.place.${place}`) }))} />
        </VillageCard>
      ) : null}
      {tool === "left" || tool === "right" ? side(tool) : null}
      {tool === "prop" ? (
        <VillageCard>
          <ChoiceChips<ComicProp | "none"> label={t("comic.prop")} testIDPrefix="comic-prop" value={panel.prop ?? "none"} onChange={(prop) => setPanel(index, (previous) => ({ ...previous, prop: prop === "none" ? null : prop }))} options={[{ value: "none", label: t("comic.nothing") }, ...COMIC_PROPS.map((prop) => ({ value: prop, label: prop }))]} />
        </VillageCard>
      ) : null}
      {tool === "name" ? (
        <VillageCard>
          <DraftInput
            testID="comic-title"
            accessibilityLabel={t("comic.name")}
            placeholder={t("comic.untitled")}
            placeholderTextColor={colors.muted}
            value={title}
            maxLength={MAX_COMIC_TITLE}
            onSave={(text) => change((previous) => ({ ...previous, title: { text } }))}
            style={input}
          />
        </VillageCard>
      ) : null}
    </>
  );
}

const STRIP_EDGE = 10;
const styles = StyleSheet.create({
  heading: { fontWeight: "800" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  // White paper in every theme: it leaves the app as an image.
  strip: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: STRIP_EDGE, gap: 10 },
  name: { color: "#17213A", fontSize: 24, lineHeight: 32, fontWeight: "900", textAlign: "center" },
  by: { color: "#3E475C", fontSize: 14, lineHeight: 20, textAlign: "center" },
});
