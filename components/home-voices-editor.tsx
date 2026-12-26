import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { VoiceRecorder } from "@/components/voice-recorder";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useFamilyRecord } from "@/hooks/use-family-record";
import { newNoteId } from "@/lib/dental-notes";
import { confirmDestructive } from "@/lib/dialogs";
import { MAX_PROFILE_NAME_LENGTH } from "@/lib/family-profiles";
import { homeVoicesAvailable, homeVoiceUri, removeHomeReading, saveHomeVoicePage } from "@/lib/home-voice-files";
import {
  cleanReader,
  HOME_VOICE_MAX_SECONDS,
  HOME_VOICE_PAGES,
  homeVoicesRecord,
  MAX_HOME_READINGS,
  MAX_HOME_VOICE_BASE64,
  missingPages,
  type HomeReading,
} from "@/lib/home-voices";
import { STORIES } from "@/lib/learning/stories";
import { playVoiceFile, stopVoiceMessage } from "@/lib/voice-playback";

type Open = Omit<HomeReading, "pages">;

/** Someone of the family reads a story of the library, one page at a time. */
export function HomeVoicesEditor() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale } = useI18n();
  const voices = useFamilyRecord(homeVoicesRecord);
  const [reader, setReader] = useState("");
  const [story, setStory] = useState<string>(STORIES[0].id);
  const [open, setOpen] = useState<Open | null>(null);
  useFocusEffect(useCallback(() => () => stopVoiceMessage(), []));

  const small = [villageStyles.small, { color: colors.muted }];
  if (!homeVoicesAvailable) {
    return <VillageCard><Text testID="home-voices-app-only" style={[villageStyles.body, { color: colors.foreground }]}>{t("homeVoices.appOnly")}</Text></VillageCard>;
  }
  if (!voices) return null;
  const titleOf = (id: string) => STORIES.find((item) => item.id === id)?.text[locale].title ?? "";
  if (open) return <PageRecorder reading={open} saved={voices.readings.find((item) => item.id === open.id)} onClose={() => setOpen(null)} />;

  const full = voices.readings.length >= MAX_HOME_READINGS;
  const name = cleanReader(reader);
  const remove = (reading: HomeReading) => confirmDestructive({
    title: t("homeVoices.removeTitle"),
    message: `${t("homeVoices.item", { story: titleOf(reading.story), reader: reading.reader })}. ${t("homeVoices.removeMessage")}`,
    cancelLabel: t("common.cancel"),
    confirmLabel: t("homeVoices.remove"),
    onConfirm: () => runAction(removeHomeReading(reading.id)),
  });
  return (
    <>
      <VillageCard>
        <Text style={small}>{t("homeVoices.text")}</Text>
        <Text style={small}>{t("homeVoices.size")}</Text>
        {full ? <Text testID="home-voices-full" style={[villageStyles.small, { color: colors.foreground }]}>{t("homeVoices.full", { max: MAX_HOME_READINGS })}</Text> : (
          <>
            <Text style={[styles.label, { color: colors.foreground }]}>{t("homeVoices.reader")}</Text>
            <TextInput
              testID="home-voices-reader"
              accessibilityLabel={t("homeVoices.reader")}
              value={reader}
              onChangeText={setReader}
              placeholder={t("homeVoices.readerPlaceholder")}
              placeholderTextColor={colors.muted}
              maxLength={MAX_PROFILE_NAME_LENGTH}
              style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
            />
            <Text style={[styles.label, { color: colors.foreground }]}>{t("homeVoices.story")}</Text>
            <ChoiceChips<string>
              label={t("homeVoices.story")}
              testIDPrefix="home-voices-story"
              value={story}
              onChange={setStory}
              options={STORIES.map((item) => ({ value: item.id, label: item.text[locale].title }))}
            />
            <VillageButton
              testID="home-voices-start"
              icon="mic"
              label={t("homeVoices.start")}
              disabled={!name}
              onPress={() => setOpen({ id: newNoteId(), story, reader: name, createdAt: Date.now() })}
            />
          </>
        )}
      </VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("homeVoices.list")}</Text>
      {voices.readings.length ? voices.readings.map((reading) => {
        const label = t("homeVoices.item", { story: titleOf(reading.story), reader: reading.reader });
        const missing = missingPages(reading);
        return (
          <VillageCard key={reading.id}>
            <Text style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>{label}</Text>
            <Text testID={`home-reading-${reading.id}`} style={[villageStyles.small, { color: colors.foreground }]}>{missing ? t("homeVoices.missing", { count: missing }) : t("homeVoices.ready")}</Text>
            <View style={villageStyles.row}>
              <VillageButton secondary icon="mic" label={t("homeVoices.open")} accessibilityLabel={`${t("homeVoices.open")}: ${label}`} onPress={() => setOpen(reading)} />
              <VillageButton secondary icon="delete-outline" label={t("homeVoices.remove")} accessibilityLabel={`${t("homeVoices.remove")}: ${label}`} onPress={() => remove(reading)} />
            </View>
          </VillageCard>
        );
      }) : <Text testID="home-voices-empty" style={small}>{t("homeVoices.empty")}</Text>}
    </>
  );
}

/** Each page is saved as soon as it is recorded: closing half-way loses nothing. */
function PageRecorder({ reading, saved, onClose }: { reading: Open; saved: HomeReading | undefined; onClose: () => void }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale } = useI18n();
  const [page, setPage] = useState(() => Math.max(0, saved?.pages.findIndex((item) => !item) ?? 0));
  const [failed, setFailed] = useState(false);
  const { title, pages } = STORIES.find((item) => item.id === reading.story)!.text[locale];
  const recorded = saved?.pages[page];
  const go = (next: number) => {
    stopVoiceMessage();
    setFailed(false);
    setPage(next);
  };
  const { id, story, reader, createdAt } = reading;
  return (
    <>
      <VillageCard>
        <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("homeVoices.item", { story: title, reader })}</Text>
        <Text style={[villageStyles.small, { color: colors.muted }]}>{t("library.page", { current: page + 1, total: HOME_VOICE_PAGES })}</Text>
        <Text testID="home-voices-page" style={[styles.page, { color: colors.foreground }]}>{pages[page]}</Text>
        <Text style={[villageStyles.small, { color: colors.muted }]}>{t("homeVoices.hint", { seconds: HOME_VOICE_MAX_SECONDS })}</Text>
        {/* A new recorder for each page: turning the page stops the microphone. */}
        <VoiceRecorder
          key={page}
          label={t(recorded ? "homeVoices.recordAgain" : "homeVoices.recordPage")}
          maxSeconds={HOME_VOICE_MAX_SECONDS}
          maxBase64={MAX_HOME_VOICE_BASE64}
          onRecorded={({ audio, seconds }) => {
            setFailed(false);
            void saveHomeVoicePage({ id, story, reader, createdAt }, page, audio, seconds).catch(() => setFailed(true));
          }}
        />
        {failed ? <Text testID="home-voices-failed" accessibilityRole="alert" style={[villageStyles.small, { color: colors.error }]}>{t("homeVoices.failed")}</Text> : null}
        {recorded ? (
          <>
            <Text testID="home-voices-saved" accessibilityLiveRegion="polite" style={[villageStyles.small, { color: colors.success }]}>{t("homeVoices.saved")}</Text>
            <VillageButton testID="home-voices-play" secondary icon="play-arrow" label={t("homeVoices.playback")} onPress={() => runAction(playVoiceFile(homeVoiceUri(recorded)))} />
          </>
        ) : null}
      </VillageCard>
      <View style={villageStyles.row}>
        {page > 0 ? <VillageButton testID="home-voices-previous" secondary icon="arrow-back" label={t("visit.previous")} onPress={() => go(page - 1)} /> : null}
        {page + 1 < HOME_VOICE_PAGES ? <VillageButton testID="home-voices-next" icon="arrow-forward" label={t("quiz.next")} onPress={() => go(page + 1)} /> : null}
        <VillageButton
          testID="home-voices-close"
          secondary={page + 1 < HOME_VOICE_PAGES}
          icon="check"
          label={t("homeVoices.finish")}
          onPress={() => {
            stopVoiceMessage();
            onClose();
          }}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, fontSize: 16 },
  page: { fontSize: 20, lineHeight: 30, fontWeight: "700" },
});
