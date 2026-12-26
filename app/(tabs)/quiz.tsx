import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import {
  ChoiceChips,
  EnergyPill,
  NoEnergyNotice,
  VillageButton,
  VillageCard,
  VillageScreen,
  villageStyles,
} from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useVillage } from "@/contexts/village-context";
import { useColors } from "@/hooks/use-colors";
import { useFamilyRecord } from "@/hooks/use-family-record";
import { familyOptions, familyQuizRecord, pickFamilyRound, type FamilyQuestion } from "@/lib/family-quiz";
import type { TranslationKey } from "@/lib/i18n";
import { isRightOrder, pickQuizRound, quizOptions, type QuizLevel, type QuizOption } from "@/lib/learning/quiz";
import type { QuizCategory, QuizQuestion } from "@/lib/learning/quiz-content";
import { SPEECH_LANGUAGE } from "@/lib/learning/tooth-names";
import { speak } from "@/lib/speech";

const CATEGORY_KEYS: Record<QuizCategory, TranslationKey> = {
  body: "quiz.category.body",
  hygiene: "quiz.category.hygiene",
  food: "quiz.category.food",
  animals: "quiz.category.animals",
  history: "quiz.category.history",
  world: "quiz.category.world",
};

/** A question as shown, from the smile quiz or from the family's own. */
type Shown = {
  id: string;
  heading: string;
  question: string;
  options: QuizOption[];
  /** «Metti in ordine»: the items in the right order. */
  order: readonly string[] | null;
  fact: string;
};
/** `family`: the parents' questions, which give no museum cards. */
type Round = { questions: Shown[]; family: boolean };
/** `chosen`: the key of the answer tapped, or the order the items were tapped in. */
type Answer = { correct: boolean; chosen: string[]; newCard: boolean };

/** «Quiz del sorriso»: three questions per round, paid with one energy, cards for right answers. */
export default function QuizScreen() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const router = useRouter();
  const { t, locale } = useI18n();
  const village = useVillage();
  const [round, setRound] = useState<Round | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [noEnergy, setNoEnergy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const familyQuestions = useFamilyRecord(familyQuizRecord)?.questions ?? [];
  const labels = useMemo(() => ({ true: t("quiz.true"), false: t("quiz.false") }), [t]);

  const shown = (question: QuizQuestion): Shown => ({
    id: question.id,
    heading: t(CATEGORY_KEYS[question.category]),
    question: question.text[locale].question,
    options: quizOptions(question, locale, labels),
    order: question.kind === "order" ? question.text[locale].items : null,
    fact: question.text[locale].fact,
  });
  const shownFamily = (question: FamilyQuestion): Shown => ({
    id: question.id,
    heading: t("familyQuiz.title"),
    question: question.question,
    options: familyOptions(question),
    order: null,
    fact: question.fact || t("familyQuiz.answerIs", { answer: question.answers[0] }),
  });

  const start = async (family: boolean) => {
    setStarting(true);
    try {
      if (!(await village.spendEnergy())) {
        setNoEnergy(true);
        return;
      }
      setRound({
        family,
        questions: family
          ? pickFamilyRound(familyQuestions).map(shownFamily)
          : pickQuizRound(new Set(village.state.cards), village.state.quizLevel).map(shown),
      });
      setIndex(0);
      setAnswers([]);
      setPicked([]);
      setNoEnergy(false);
    } finally {
      setStarting(false);
    }
  };

  const record = (correct: boolean, chosen: string[]) => {
    if (!round || answers[index]) return;
    const question = round.questions[index];
    const newCard = !round.family && correct && !village.state.cards.includes(question.id);
    setAnswers((previous) => [...previous, { correct, chosen, newCard }]);
    if (correct && !round.family) runAction(village.collectCard(question.id));
  };

  /** «Metti in ordine»: tap from the first to the last; tapping a placed item takes it back. */
  const pick = (key: string, total: number) => {
    if (!round || answers[index]) return;
    const at = picked.indexOf(key);
    const next = at >= 0 ? picked.slice(0, at) : [...picked, key];
    setPicked(next);
    if (next.length === total) record(isRightOrder(next, total), next);
  };

  const readAloud = ({ question, options }: Shown) =>
    speak([question, ...options.map((option) => option.label)].join(". "), SPEECH_LANGUAGE[locale]);

  // Intro: level and start.
  if (!round) {
    return (
      <VillageScreen testID="quiz-screen" eyebrow={t("village.school.title")} title={t("quiz.title")}>
        <EnergyPill />
        <VillageCard>
          <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("quiz.intro")}</Text>
          <Text style={[villageStyles.small, { color: colors.muted }]}>{t("quiz.levelLabel")}</Text>
          <ChoiceChips<QuizLevel>
            label={t("quiz.levelLabel")}
            testIDPrefix="quiz-level"
            value={village.state.quizLevel}
            onChange={(quizLevel) => runAction(village.update({ quizLevel }))}
            options={[
              { value: 1, label: t("quiz.level.young") },
              { value: 2, label: t("quiz.level.older") },
            ]}
          />
          <VillageButton
            testID="quiz-start"
            icon="play-arrow"
            label={t("quiz.start")}
            disabled={starting || !village.ready}
            onPress={() => runAction(start(false))}
          />
        </VillageCard>
        <VillageCard>
          <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("familyQuiz.title")}</Text>
          {familyQuestions.length ? (
            <>
              <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("familyQuiz.count", { count: familyQuestions.length })}</Text>
              <VillageButton
                testID="family-quiz-start"
                icon="play-arrow"
                label={t("familyQuiz.play")}
                disabled={starting || !village.ready}
                onPress={() => runAction(start(true))}
              />
            </>
          ) : null}
          <VillageButton testID="family-quiz-open" secondary icon="edit" label={t("familyQuiz.write")} onPress={() => router.push("/(tabs)/family-quiz")} />
        </VillageCard>
        {noEnergy ? <NoEnergyNotice /> : null}
        <Text style={[villageStyles.small, { color: colors.muted }]}>{t("quiz.reviewNote")}</Text>
      </VillageScreen>
    );
  }

  // End of the round.
  if (index >= round.questions.length) {
    const right = answers.filter((item) => item.correct).length;
    const cards = answers.filter((item) => item.newCard).length;
    return (
      <VillageScreen testID="quiz-screen" eyebrow={t("village.school.title")} title={t("quiz.title")}>
        <VillageCard>
          <Text testID="quiz-result" accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>
            {t("quiz.result", { right, total: round.questions.length })}
          </Text>
          <Text style={[villageStyles.body, { color: colors.foreground }]}>
            {round.family ? t("familyQuiz.done") : cards ? t("quiz.newCards", { count: cards }) : t("quiz.noNewCards")}
          </Text>
          {round.family ? null : <VillageButton testID="quiz-museum" icon="museum" label={t("quiz.openMuseum")} onPress={() => router.push("/(tabs)/museum")} />}
          <VillageButton secondary label={t("quiz.again")} onPress={() => setRound(null)} />
        </VillageCard>
      </VillageScreen>
    );
  }

  const question = round.questions[index];
  const { options } = question;
  const given = answers[index];
  return (
    <VillageScreen testID="quiz-screen" eyebrow={question.heading} title={t("quiz.progress", { current: index + 1, total: round.questions.length })}>
      <VillageCard>
        <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>
          {question.question}
        </Text>
        <VillageButton secondary icon="volume-up" label={t("quiz.listen")} onPress={() => readAloud(question)} />
        {question.order ? (
          <>
            <Text style={[villageStyles.small, { color: colors.muted }]}>{t("quiz.orderHint")}</Text>
            <View style={styles.options}>
              {options.map((option, optionIndex) => {
                const place = (given?.chosen ?? picked).indexOf(option.key);
                const placed = place >= 0;
                const rightPlace = Boolean(given) && option.key === String(place);
                const wrongPlace = Boolean(given) && !rightPlace;
                return (
                  <Pressable
                    key={option.key}
                    testID={`quiz-item-${optionIndex}`}
                    accessibilityRole="button"
                    accessibilityLabel={placed ? t("quiz.orderPlaced", { label: option.label, place: place + 1 }) : option.label}
                    accessibilityState={{ disabled: Boolean(given), selected: placed }}
                    disabled={Boolean(given)}
                    onPress={() => pick(option.key, options.length)}
                    style={({ pressed }) => [
                      styles.option,
                      {
                        borderColor: rightPlace ? "#17633F" : wrongPlace ? "#B42318" : placed ? colors.primary : colors.border,
                        backgroundColor: rightPlace ? "#E3F6EA" : wrongPlace ? "#FDECEC" : colors.surface,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={[styles.badge, { backgroundColor: placed ? colors.primary : colors.primarySoft, borderColor: colors.border }]}>
                      <Text style={[styles.badgeText, { color: placed ? colors.primaryText : colors.foreground }]}>{placed ? place + 1 : ""}</Text>
                    </View>
                    <Text style={[styles.optionText, { color: rightPlace || wrongPlace ? "#17213C" : colors.foreground }]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {!given && picked.length > 0 ? (
              <VillageButton secondary icon="undo" label={t("quiz.orderReset")} onPress={() => setPicked([])} />
            ) : null}
          </>
        ) : (
          <View style={styles.options}>
            {options.map((option, optionIndex) => {
              const chosen = given?.chosen[0] === option.key;
              const reveal = Boolean(given) && option.correct;
              return (
                <Pressable
                  key={option.key}
                  testID={`quiz-answer-${optionIndex}`}
                  accessibilityRole="button"
                  accessibilityLabel={option.label}
                  accessibilityState={{ disabled: Boolean(given), selected: chosen }}
                  disabled={Boolean(given)}
                  onPress={() => record(option.correct, [option.key])}
                  style={({ pressed }) => [
                    styles.option,
                    {
                      borderColor: reveal ? "#17633F" : chosen ? "#B42318" : colors.border,
                      backgroundColor: reveal ? "#E3F6EA" : chosen ? "#FDECEC" : colors.surface,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  {option.picture ? (
                    <Text accessible={false} importantForAccessibility="no" style={styles.picture}>
                      {option.picture}
                    </Text>
                  ) : null}
                  {reveal || chosen ? (
                    <MaterialIcons
                      accessible={false}
                      name={reveal ? "check-circle" : "highlight-off"}
                      size={24}
                      color={reveal ? "#17633F" : "#B42318"}
                    />
                  ) : null}
                  <Text style={[styles.optionText, { color: reveal || chosen ? "#17213C" : colors.foreground }]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </VillageCard>
      {given ? (
        <VillageCard>
          <Text testID="quiz-feedback" accessibilityRole="alert" style={[villageStyles.title, { color: colors.foreground }]}>
            {t(given.correct ? "quiz.right" : "quiz.almost")}
          </Text>
          {question.order && !given.correct ? (
            <View style={styles.rightOrder}>
              <Text style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>{t("quiz.orderRight")}</Text>
              {question.order.map((item, itemIndex) => (
                <Text key={item} style={[villageStyles.body, { color: colors.foreground }]}>
                  {itemIndex + 1}. {item}
                </Text>
              ))}
            </View>
          ) : null}
          <Text style={[villageStyles.body, { color: colors.foreground }]}>{question.fact}</Text>
          {given.newCard ? (
            <Text style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>{t("quiz.cardWon")}</Text>
          ) : null}
          <VillageButton
            testID="quiz-next"
            icon="arrow-forward"
            label={t(index + 1 < round.questions.length ? "quiz.next" : "quiz.finish")}
            onPress={() => {
              setPicked([]);
              setIndex((value) => value + 1);
            }}
          />
        </VillageCard>
      ) : null}
    </VillageScreen>
  );
}

const styles = StyleSheet.create({
  options: { gap: 10 },
  option: { minHeight: 56, borderRadius: 16, borderWidth: 2, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 10 },
  optionText: { flex: 1, fontSize: 17, lineHeight: 24, fontWeight: "700" },
  pressed: { opacity: 0.85 },
  picture: { fontSize: 30, lineHeight: 38 },
  badge: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  badgeText: { fontSize: 16, lineHeight: 20, fontWeight: "900" },
  rightOrder: { gap: 4 },
});
