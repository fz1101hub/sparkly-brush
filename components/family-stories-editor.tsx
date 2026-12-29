import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { StoryBooklet } from "@/components/story-booklet";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useFamilyRecord } from "@/hooks/use-family-record";
import { BRUSHLINGS, type BrushlingId } from "@/lib/brushlings";
import { newNoteId } from "@/lib/dental-notes";
import { confirmDestructive } from "@/lib/dialogs";
import { cleanStory, familyStoriesRecord, MAX_FAMILY_STORIES, MAX_STORY_PAGE, MAX_STORY_TITLE, type FamilyStory } from "@/lib/family-stories";
import { homeVoicesAvailable, removeHomeReading } from "@/lib/home-voice-files";
import { familyStoryKey, HOME_VOICE_PAGES, homeVoicesRecord } from "@/lib/home-voices";
import type { SupportedLocale } from "@/lib/locale-types";

type Draft = { id: string | null; title: string; hero: BrushlingId; locale: SupportedLocale | null; pages: string[] };
const EMPTY: Draft = { id: null, title: "", hero: BRUSHLINGS[0].id, locale: null, pages: [""] };

/** Write, change and delete the family's own stories, up to four pages like the app's. */
export function FamilyStoriesEditor() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const router = useRouter();
  const { t, locale } = useI18n();
  const saved = useFamilyRecord(familyStoriesRecord);
  const voices = useFamilyRecord(homeVoicesRecord);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [bookOf, setBookOf] = useState<string | null>(null);
  if (!saved) return null;
  const { stories } = saved;
  const clean = cleanStory({ ...draft, id: draft.id ?? "new", locale: draft.locale ?? locale });
  const full = stories.length >= MAX_FAMILY_STORIES && !draft.id;
  const readings = (id: string) => (voices?.readings ?? []).filter((reading) => reading.story === familyStoryKey(id));
  const save = () => {
    if (!clean) return;
    const next = { ...clean, id: draft.id ?? newNoteId() };
    runAction(familyStoriesRecord.change((previous) => ({
      ...previous,
      stories: previous.stories.some((item) => item.id === next.id)
        ? previous.stories.map((item) => (item.id === next.id ? next : item))
        : [...previous.stories, next],
    })).then(() => setDraft(EMPTY)));
  };
  const remove = (story: FamilyStory) => confirmDestructive({
    title: t("familyStories.removeTitle"),
    message: readings(story.id).length ? `${story.title}. ${t("familyStories.removeMessage")}` : story.title,
    cancelLabel: t("common.cancel"),
    confirmLabel: t("homeVoices.remove"),
    onConfirm: () => {
      if (draft.id === story.id) setDraft(EMPTY);
      runAction(familyStoriesRecord.change((previous) => ({ ...previous, stories: previous.stories.filter((item) => item.id !== story.id) })).then(async () => {
        for (const reading of readings(story.id)) await removeHomeReading(reading.id);
      }));
    },
  });
  const input = [styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }];
  const label = [styles.label, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  return (
    <>
      <VillageCard>
        <Text style={small}>{t("familyStories.text")}</Text>
        {full ? <Text testID="family-stories-full" style={[villageStyles.small, { color: colors.foreground }]}>{t("familyStories.full", { max: MAX_FAMILY_STORIES })}</Text> : (
          <>
            <Text style={label}>{t("familyStories.storyTitle")}</Text>
            <TextInput
              testID="family-story-title"
              accessibilityLabel={t("familyStories.storyTitle")}
              value={draft.title}
              onChangeText={(title) => setDraft((previous) => ({ ...previous, title }))}
              placeholder={t("familyStories.titlePlaceholder")}
              placeholderTextColor={colors.muted}
              maxLength={MAX_STORY_TITLE}
              style={input}
            />
            <Text style={label}>{t("familyStories.hero")}</Text>
            <ChoiceChips<BrushlingId>
              label={t("familyStories.hero")}
              testIDPrefix="family-story-hero"
              value={draft.hero}
              onChange={(hero) => setDraft((previous) => ({ ...previous, hero }))}
              options={BRUSHLINGS.map((creature) => ({ value: creature.id, label: creature.name }))}
            />
            {draft.pages.map((page, index) => (
              <View key={index} style={styles.field}>
                <Text style={label}>{t("familyStories.page", { number: index + 1 })}</Text>
                <TextInput
                  testID={`family-story-page-${index + 1}`}
                  accessibilityLabel={t("familyStories.page", { number: index + 1 })}
                  value={page}
                  onChangeText={(text) => setDraft((previous) => ({ ...previous, pages: previous.pages.map((item, at) => (at === index ? text : item)) }))}
                  placeholder={index === 0 ? t("familyStories.pagePlaceholder") : undefined}
                  placeholderTextColor={colors.muted}
                  maxLength={MAX_STORY_PAGE}
                  multiline
                  style={[input, styles.multiline]}
                />
              </View>
            ))}
            {draft.pages.length < HOME_VOICE_PAGES ? (
              <VillageButton testID="family-story-add-page" secondary icon="add" label={t("familyStories.addPage")} onPress={() => setDraft((previous) => ({ ...previous, pages: [...previous.pages, ""] }))} />
            ) : null}
            {draft.id && readings(draft.id).length ? <Text testID="family-story-voice-note" style={[villageStyles.small, { color: colors.foreground }]}>{t("familyStories.voiceNote")}</Text> : null}
            <VillageButton testID="family-story-save" icon="check" label={t("familyStories.save")} disabled={!clean} onPress={save} />
            {draft.id ? <VillageButton testID="family-story-cancel" secondary label={t("common.cancel")} onPress={() => setDraft(EMPTY)} /> : null}
          </>
        )}
      </VillageCard>
      {stories.length ? stories.map((story) => (
        <VillageCard key={story.id}>
          <Text testID={`family-story-${story.id}`} style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>{story.title}</Text>
          <Text numberOfLines={2} style={small}>{story.pages[0]}</Text>
          <View style={villageStyles.row}>
            {homeVoicesAvailable ? (
              <VillageButton
                secondary
                icon="mic"
                label={t("familyStories.record")}
                accessibilityLabel={`${t("familyStories.record")}: ${story.title}`}
                onPress={() => router.push(`/(tabs)/home-voices?story=${familyStoryKey(story.id)}&at=${Date.now()}`)}
              />
            ) : null}
            <VillageButton
              testID={`family-story-book-${story.id}`}
              secondary
              icon="menu-book"
              label={t(bookOf === story.id ? "storyBook.close" : "storyBook.open")}
              accessibilityLabel={`${t(bookOf === story.id ? "storyBook.close" : "storyBook.open")}: ${story.title}`}
              onPress={() => setBookOf(bookOf === story.id ? null : story.id)}
            />
            <VillageButton secondary icon="edit" label={t("familyQuiz.change")} accessibilityLabel={t("familyQuiz.edit", { text: story.title })} onPress={() => setDraft({ ...story, pages: [...story.pages] })} />
            <VillageButton secondary icon="delete-outline" label={t("homeVoices.remove")} accessibilityLabel={`${t("homeVoices.remove")}: ${story.title}`} onPress={() => remove(story)} />
          </View>
          {bookOf === story.id ? <StoryBooklet story={story} /> : null}
        </VillageCard>
      )) : <Text testID="family-stories-empty" style={small}>{t("familyStories.empty")}</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  multiline: { minHeight: 110, textAlignVertical: "top" },
});
