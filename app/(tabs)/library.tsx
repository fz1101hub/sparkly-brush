import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { BrushlingAvatar } from "@/components/brushling-avatar";
import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, VillageScreen, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useVillage } from "@/contexts/village-context";
import { useColors } from "@/hooks/use-colors";
import { useFamilyRecord } from "@/hooks/use-family-record";
import { useLibraryStories, type LibraryStory } from "@/hooks/use-library-stories";
import { BRUSHLINGS } from "@/lib/brushlings";
import { homeVoicesAvailable, homeVoiceUri } from "@/lib/home-voice-files";
import { homeVoicesRecord, readingsOf } from "@/lib/home-voices";
import { speak, stopSpeaking } from "@/lib/speech";
import { playVoiceFile, stopVoiceMessage } from "@/lib/voice-playback";

function silence(): void {
  stopSpeaking();
  stopVoiceMessage();
}

/**
 * «Biblioteca delle storie»: short stories, the app's and the ones written at home, read aloud
 * by the phone or by a voice from home; free, also at bedtime.
 */
export default function LibraryScreen() {
  const runAction = useAsyncAction();
  const router = useRouter();
  const colors = useColors();
  const { t } = useI18n();
  const village = useVillage();
  const stories = useLibraryStories();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const story = stories.find((item) => item.key === openKey);
  const [turned, setPage] = useState(0);
  // A story shortened while it is open here stops at its last page.
  const page = Math.min(turned, (story?.pages.length ?? 1) - 1);
  const voices = useFamilyRecord(homeVoicesRecord);
  /** Who reads: a reading of the family, or null for the phone's voice. */
  const [readerId, setReaderId] = useState<string | null>(null);

  const open = (next: LibraryStory) => {
    setOpenKey(next.key);
    // A voice from home comes first: it is why it was recorded.
    setReaderId(readingsOf(voices, next.key, next.pages.length)[0]?.id ?? null);
    setPage(0);
  };
  // Tabs stay mounted: leaving the library, the story stops being read.
  useFocusEffect(useCallback(() => silence, []));
  const close = () => {
    silence();
    setOpenKey(null);
  };

  if (story) {
    const readings = readingsOf(voices, story.key, story.pages.length);
    const reading = readings.find((item) => item.id === readerId);
    const listen = () => {
      silence();
      const recorded = reading?.pages[page];
      if (recorded) runAction(playVoiceFile(homeVoiceUri(recorded)));
      else speak(story.pages[page], story.language);
    };
    const last = page === story.pages.length - 1;
    const hero = BRUSHLINGS.find((creature) => creature.id === story.hero);
    return (
      <VillageScreen testID="library-screen" eyebrow={t("village.library.title")} title={story.title}>
        <VillageCard style={styles.center}>
          {hero ? <BrushlingAvatar creature={hero} size={120} framed={false} /> : null}
          <Text style={[villageStyles.small, { color: colors.muted }]}>
            {t("library.page", { current: page + 1, total: story.pages.length })}
          </Text>
          <Text testID="library-page" style={[styles.page, { color: colors.foreground }]}>{story.pages[page]}</Text>
          <VillageButton secondary icon="volume-up" label={t("quiz.listen")} onPress={listen} />
          {readings.length ? (
            <>
              <Text style={[villageStyles.small, { color: colors.muted }]}>{t("homeVoices.voice")}</Text>
              <ChoiceChips<string>
                label={t("homeVoices.voice")}
                testIDPrefix="library-voice"
                value={reading?.id ?? "phone"}
                onChange={(value) => {
                  silence();
                  setReaderId(value === "phone" ? null : value);
                }}
                options={[...readings.map((item) => ({ value: item.id, label: item.reader })), { value: "phone", label: t("homeVoices.phone") }]}
              />
            </>
          ) : null}
        </VillageCard>
        <View style={villageStyles.row}>
          {page > 0 ? (
            <View style={styles.action}>
              <VillageButton secondary icon="arrow-back" label={t("visit.previous")} onPress={() => {
                silence();
                setPage(page - 1);
              }} />
            </View>
          ) : null}
          <View style={styles.action}>
            {last ? (
              <VillageButton
                testID="library-end"
                icon="check"
                label={t("library.end")}
                onPress={() => {
                  if (!story.own) {
                    runAction(village.apply((state) =>
                      state.storiesRead.includes(story.key) ? state : { ...state, storiesRead: [...state.storiesRead, story.key] },
                    ));
                  }
                  close();
                }}
              />
            ) : (
              <VillageButton
                testID="library-next"
                icon="arrow-forward"
                label={t("quiz.next")}
                onPress={() => {
                  silence();
                  setPage(page + 1);
                }}
              />
            )}
          </View>
        </View>
      </VillageScreen>
    );
  }

  return (
    <VillageScreen testID="library-screen" eyebrow={t("village.title")} title={t("village.library.title")}>
      <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("library.intro")}</Text>
      {stories.map((item) => {
        const hero = BRUSHLINGS.find((creature) => creature.id === item.hero);
        const readers = readingsOf(voices, item.key, item.pages.length).map((reading) => reading.reader);
        const read = village.state.storiesRead.includes(item.key);
        return (
          <VillageCard key={item.key}>
            <View style={villageStyles.row}>
              {hero ? <BrushlingAvatar creature={hero} size={64} framed={false} /> : null}
              <View style={styles.copy}>
                <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{item.title}</Text>
                {item.own ? <Text style={[villageStyles.small, { color: colors.muted }]}>{t("familyStories.own")}</Text> : null}
                {readers.length ? <Text testID={`library-voices-${item.key}`} style={[villageStyles.small, { color: colors.foreground }]}>{t("homeVoices.readBy", { names: readers.join(", ") })}</Text> : null}
                {read ? <Text style={[villageStyles.small, { color: colors.muted }]}>{t("library.read")}</Text> : null}
              </View>
            </View>
            <VillageButton testID={`library-open-${item.key}`} icon="menu-book" label={t("library.open")} onPress={() => open(item)} />
          </VillageCard>
        );
      })}
      <VillageButton testID="library-write" secondary icon="edit" label={t("familyStories.write")} onPress={() => router.push("/(tabs)/family-stories")} />
      {homeVoicesAvailable ? <VillageButton testID="library-record" secondary icon="record-voice-over" label={t("homeVoices.record")} onPress={() => router.push("/(tabs)/home-voices")} /> : null}
    </VillageScreen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center" },
  page: { fontSize: 20, lineHeight: 30, fontWeight: "700", textAlign: "center" },
  copy: { flex: 1, minWidth: 160 },
  action: { flexGrow: 1, flexBasis: 140 },
});
