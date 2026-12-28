import { useState } from "react";
import { Share, StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { BrushlingAvatar } from "@/components/brushling-avatar";
import { DesignText as Text } from "@/components/design-text";
import { NumberedSteps } from "@/components/numbered-steps";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrushling } from "@/contexts/brushling-context";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { getBrushling, getEvolution, getEvolutionIndex, localizeBrushling } from "@/lib/brushlings";
import { GIFT_EMOJI, giftShelf, lastDayOf, readVisitMessage, travelName, VISIT_CODE_DAYS, VISIT_GIFTS, VISIT_GREETINGS, visitCode, visitorsOf, type CreatureVisit, type SentVisit, type VisitGift, type VisitGreeting } from "@/lib/creature-visits";
import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { newNoteId } from "@/lib/dental-notes";
import { confirmDestructive } from "@/lib/dialogs";

/** Who is visiting now, the message to send one's own creature, the place to paste a friend's. */
export function CreatureVisits() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { extras, apply, ready } = useExtras();
  const { requireParent } = useParentGate();
  const { selected, stats: { level } } = useBrushling();
  const childName = useChildName();
  const today = localDateKey(useCurrentDayTimestamp());
  const [gift, setGift] = useState<VisitGift>("balloon");
  const [greeting, setGreeting] = useState<VisitGreeting>("play");
  const [message, setMessage] = useState("");
  const [shown, setShown] = useState<string | null>(null);
  const [arrived, setArrived] = useState<string | null>(null);
  if (!ready) return null;

  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  const guests = visitorsOf(extras.visits, today);
  const shelf = giftShelf(extras.visits);
  const name = travelName(extras.creatureNames[selected.id], childName, getEvolution(localizeBrushling(selected, t), level).name);
  const giftName = (id: VisitGift) => `${GIFT_EMOJI[id]} ${t(`visits.gift.${id}`)}`;
  const send = async () => {
    const visit: SentVisit = { id: newNoteId(), creature: selected.id, stage: getEvolutionIndex(selected, level), name, gift, greeting, sentOn: today };
    const text = [t("visits.messageTitle", { name }), `💬 ${t(`visits.say.${greeting}`)} ${GIFT_EMOJI[gift]}`, "", t("visits.messageHow"), visitCode(visit)].join("\n");
    await apply((previous) => ({ ...previous, visitsSent: [...previous.visitsSent, visit.id] }));
    try {
      await Share.share({ message: text });
    } catch {
      // No share window here (some browsers): the message is shown, to be copied by hand.
      setShown(text);
    }
  };
  const read = message.trim() ? readVisitMessage(message, today, extras.visits, extras.visitsSent) : null;
  const welcome = (visit: SentVisit) => requireParent(() => {
    const { sentOn: _, ...traveller } = visit;
    runAction(apply((previous) => ({ ...previous, visits: [...previous.visits.filter((item) => item.id !== visit.id), { ...traveller, arrivedOn: today }] })).then(() => {
      setArrived(visit.name);
      setMessage("");
    }));
  });
  const remove = (visit: CreatureVisit) => requireParent(() => confirmDestructive({
    title: t("visits.removeTitle", { name: visit.name }),
    message: t("visits.removeText"),
    cancelLabel: t("common.cancel"),
    confirmLabel: t("common.delete"),
    onConfirm: () => runAction(apply((previous) => ({ ...previous, visits: previous.visits.filter((item) => item.id !== visit.id) }))),
  }));
  return (
    <>
      <Text style={body}>{t("visits.text")}</Text>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("visits.guests")}</Text>
        {arrived ? <Text testID="visit-arrived" accessibilityLiveRegion="polite" style={[body, styles.strong]}>🎉 {t("visits.arrived", { name: arrived })}</Text> : null}
        {guests.length ? guests.map((visit) => (
          <View key={visit.id} testID="visit-guest" style={styles.guest}>
            <BrushlingAvatar creature={getBrushling(visit.creature)} stageIndex={visit.stage} size={96} showLevelBadge={false} customName={visit.name} />
            <View style={styles.copy}>
              <Text style={[body, styles.strong]}>{visit.name}</Text>
              <Text style={body}>💬 {t(`visits.say.${visit.greeting}`)}</Text>
              <Text style={body}>{giftName(visit.gift)}</Text>
              <Text style={small}>{t("visits.until", { date: formatDate(parseLocalDateKey(lastDayOf(visit)), { weekday: "long", day: "numeric", month: "long" }) })}</Text>
              <VillageButton testID="visit-remove" secondary icon="delete-outline" label={t("common.delete")} accessibilityLabel={`${t("common.delete")}: ${visit.name}`} onPress={() => remove(visit)} />
            </View>
          </View>
        )) : <Text testID="visit-nobody" style={small}>{t("visits.nobody")}</Text>}
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("visits.send", { name })}</Text>
        <View style={styles.centre}><BrushlingAvatar creature={selected} level={level} size={110} showLevelBadge={false} customName={name} /></View>
        <Text style={body}>{t("visits.whichGift")}</Text>
        <ChoiceChips<VisitGift> label={t("visits.whichGift")} testIDPrefix="visit-gift" value={gift} onChange={setGift} options={VISIT_GIFTS.map((value) => ({ value, label: giftName(value) }))} />
        <Text style={body}>{t("visits.whichGreeting")}</Text>
        <ChoiceChips<VisitGreeting> label={t("visits.whichGreeting")} testIDPrefix="visit-say" value={greeting} onChange={setGreeting} options={VISIT_GREETINGS.map((value) => ({ value, label: t(`visits.say.${value}`) }))} />
        <VillageButton testID="visit-send" icon="share" label={t("visits.sendButton")} onPress={() => requireParent(() => runAction(send()))} />
        {shown ? <Text testID="visit-message" selectable style={small}>{shown}</Text> : null}
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("visits.receive")}</Text>
        <NumberedSteps testID="visit-steps" steps={[t("dayShare.step.1"), t("dayShare.step.2")]} />
        <TextInput
          testID="visit-input"
          accessibilityLabel={t("dayShare.input")}
          placeholder={t("dayShare.input")}
          placeholderTextColor={colors.muted}
          value={message}
          onChangeText={(text) => {
            setArrived(null);
            setMessage(text);
          }}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
        />
        {read && "problem" in read ? (
          <Text testID="visit-problem" accessibilityLiveRegion="polite" style={[villageStyles.body, { color: colors.error }]}>
            {read.problem === "broken" ? t("dayShare.problem.broken") : t(`visits.problem.${read.problem}`, { days: VISIT_CODE_DAYS })}
          </Text>
        ) : null}
        {read && "visit" in read ? (
          <View testID="visit-preview" accessibilityLiveRegion="polite" style={styles.centre}>
            <BrushlingAvatar creature={getBrushling(read.visit.creature)} stageIndex={read.visit.stage} size={110} showLevelBadge={false} customName={read.visit.name} />
            <Text style={[body, styles.strong]}>{read.visit.name}</Text>
            <Text style={body}>💬 {t(`visits.say.${read.visit.greeting}`)} {giftName(read.visit.gift)}</Text>
            <VillageButton testID="visit-welcome" icon="waving-hand" label={t("visits.welcome")} onPress={() => welcome(read.visit)} />
          </View>
        ) : null}
      </VillageCard>
      {shelf.length ? (
        <VillageCard>
          <Text accessibilityRole="header" style={title}>{t("visits.shelf")}</Text>
          <View testID="visit-shelf" style={villageStyles.row}>
            {shelf.map((item) => <Text key={item.gift} style={body}>{giftName(item.gift)}{item.count > 1 ? ` × ${item.count}` : ""}</Text>)}
          </View>
        </VillageCard>
      ) : null}
      <Text style={small}>{t("visits.note")}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: "800" },
  guest: { flexDirection: "row", flexWrap: "wrap", gap: 12, alignItems: "flex-start" },
  copy: { flex: 1, minWidth: 160, gap: 4, alignItems: "flex-start" },
  centre: { alignItems: "center", gap: 8 },
  input: { minHeight: 96, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, textAlignVertical: "top" },
});
