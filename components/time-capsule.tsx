import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { VoiceRecorder } from "@/components/voice-recorder";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useVillage } from "@/contexts/village-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey } from "@/lib/day-progress";
import { newNoteId } from "@/lib/dental-notes";
import { confirmDestructive } from "@/lib/dialogs";
import { CAPSULE_MAX_SECONDS, isCapsuleReady, MAX_CAPSULE_BASE64, MAX_CAPSULE_TEXT, MAX_CAPSULES, type Capsule, type CapsuleOpens } from "@/lib/time-capsule";
import { playVoiceMessage, stopVoiceMessage } from "@/lib/voice-playback";

/** A message the child leaves for later: closed now, it opens at the next lost tooth or birthday. */
export function TimeCapsules() {
  const runAction = useAsyncAction();
  const router = useRouter();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { extras, apply, ready } = useExtras();
  const { requireParent } = useParentGate();
  const { lostTeeth } = useVillage().state;
  const today = localDateKey(useCurrentDayTimestamp());
  const [opens, setOpens] = useState<CapsuleOpens>("tooth");
  const [text, setText] = useState("");
  const [audio, setAudio] = useState<Capsule["audio"]>(null);
  const [making, setMaking] = useState(false);
  const [sealed, setSealed] = useState(false);
  useFocusEffect(useCallback(() => stopVoiceMessage, []));
  if (!ready) return null;
  const { capsules, birthday } = extras;
  const closed = capsules.filter((capsule) => !capsule.openedOn).length;
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  const date = (timestamp: number) => formatDate(timestamp, { day: "numeric", month: "long", year: "numeric" });
  const remove = (capsule: Capsule) => requireParent(() => confirmDestructive({
    title: t("capsule.removeTitle"),
    message: t("capsule.removeText"),
    cancelLabel: t("common.cancel"),
    confirmLabel: t("common.delete"),
    onConfirm: () => {
      stopVoiceMessage();
      runAction(apply((previous) => ({ ...previous, capsules: previous.capsules.filter((item) => item.id !== capsule.id) })));
    },
  }));
  const seal = () => {
    stopVoiceMessage();
    const capsule: Capsule = { id: newNoteId(), sealedAt: Date.now(), opens, teeth: lostTeeth.map((tooth) => tooth.id), text: text.trim(), audio, openedOn: null };
    runAction(apply((previous) => ({ ...previous, capsules: [...previous.capsules, capsule] })).then(() => {
      setText("");
      setAudio(null);
      setMaking(false);
      setSealed(true);
    }));
  };
  const listen = (recorded: NonNullable<Capsule["audio"]>, recordedAt: number) => runAction(playVoiceMessage({ ...recorded, recordedAt, repeat: false, heardAt: null }));
  return (
    <>
      <Text style={body}>{t("capsule.text")}</Text>
      {capsules.map((capsule) => {
        const open = isCapsuleReady(capsule, lostTeeth, birthday, today);
        return (
          <View key={capsule.id} testID={capsule.openedOn ? "capsule-opened" : open ? "capsule-ready" : "capsule-closed"}><VillageCard>
            <Text accessibilityRole="header" style={title}>{capsule.openedOn ? "💌" : open ? "🎁" : "🔒"} {t("capsule.sealedOn", { date: date(capsule.sealedAt) })}</Text>
            {capsule.openedOn ? (
              <>
                {capsule.text ? <Text testID="capsule-text" style={body}>{capsule.text}</Text> : null}
                {capsule.audio ? <VillageButton testID="capsule-listen" icon="volume-up" label={t("quiz.listen")} onPress={() => listen(capsule.audio!, capsule.sealedAt)} /> : null}
              </>
            ) : open ? (
              <VillageButton
                testID="capsule-open"
                icon="celebration"
                label={t("capsule.open")}
                onPress={() => {
                  runAction(apply((previous) => ({ ...previous, capsules: previous.capsules.map((item) => (item.id === capsule.id ? { ...item, openedOn: today } : item)) })));
                  if (capsule.audio) listen(capsule.audio, capsule.sealedAt);
                }}
              />
            ) : <Text style={body}>{t(`capsule.waits.${capsule.opens}`)}</Text>}
            <VillageButton testID="capsule-remove" secondary icon="delete-outline" label={t("common.delete")} accessibilityLabel={`${t("common.delete")}: ${t("capsule.sealedOn", { date: date(capsule.sealedAt) })}`} onPress={() => remove(capsule)} />
          </VillageCard></View>
        );
      })}
      {sealed ? <Text testID="capsule-sealed" accessibilityLiveRegion="polite" style={[body, styles.strong]}>{t("capsule.sealed")}</Text> : null}
      {making ? (
        <VillageCard>
          <Text accessibilityRole="header" style={title}>{t("capsule.new")}</Text>
          <Text style={small}>{t("capsule.ideas")}</Text>
          <ChoiceChips<CapsuleOpens>
            label={t("capsule.when")}
            testIDPrefix="capsule-when"
            value={opens}
            onChange={setOpens}
            options={(["tooth", "birthday"] as const).map((value) => ({ value, label: t(`capsule.when.${value}`) }))}
          />
          {opens === "birthday" && !birthday ? (
            <>
              <Text testID="capsule-no-birthday" style={body}>{t("capsule.noBirthday")}</Text>
              <VillageButton testID="capsule-birthday" secondary icon="cake" label={t("birthday.title")} onPress={() => router.push("/(tabs)/birthday")} />
            </>
          ) : null}
          <VoiceRecorder
            label={t("capsule.record", { seconds: CAPSULE_MAX_SECONDS })}
            maxSeconds={CAPSULE_MAX_SECONDS}
            maxBase64={MAX_CAPSULE_BASE64}
            onRecorded={({ audio: data, mimeType, seconds }) => setAudio({ audio: data, mimeType, seconds })}
          />
          {audio ? <VillageButton testID="capsule-preview" secondary icon="volume-up" label={t("quiz.listen")} onPress={() => listen(audio, Date.now())} /> : null}
          <TextInput
            testID="capsule-write"
            accessibilityLabel={t("capsule.write")}
            placeholder={t("capsule.write")}
            placeholderTextColor={colors.muted}
            value={text}
            onChangeText={setText}
            maxLength={MAX_CAPSULE_TEXT}
            multiline
            style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
          />
          <VillageButton testID="capsule-seal" icon="lock" label={t("capsule.seal")} disabled={(!audio && !text.trim()) || (opens === "birthday" && !birthday)} onPress={seal} />
        </VillageCard>
      ) : closed >= MAX_CAPSULES ? <Text testID="capsule-full" style={small}>{t("capsule.full")}</Text> : (
        // A voice is recorded: a grown-up says yes first.
        <VillageButton testID="capsule-new" icon="add" label={t("capsule.new")} onPress={() => requireParent(() => {
          setSealed(false);
          setMaking(true);
        })} />
      )}
      <Text style={small}>{t("capsule.note")}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: "800" },
  input: { minHeight: 96, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, textAlignVertical: "top" },
});
