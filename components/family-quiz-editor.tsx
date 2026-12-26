import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useFamilyRecord } from "@/hooks/use-family-record";
import { newNoteId } from "@/lib/dental-notes";
import { confirmDestructive } from "@/lib/dialogs";
import {
  answersRepeated,
  cleanQuestion,
  familyQuizRecord,
  MAX_FAMILY_ANSWER,
  MAX_FAMILY_FACT,
  MAX_FAMILY_QUESTION,
  MAX_FAMILY_QUESTIONS,
  type FamilyQuestion,
} from "@/lib/family-quiz";

type Draft = { id: string | null; question: string; right: string; wrong: string; wrongMore: string; fact: string };
const EMPTY: Draft = { id: null, question: "", right: "", wrong: "", wrongMore: "", fact: "" };

/** The parents write, change and delete the questions of «Il quiz di casa». */
export function FamilyQuizEditor() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const quiz = useFamilyRecord(familyQuizRecord);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  if (!quiz) return null;
  const { questions } = quiz;
  const answers = [draft.right, draft.wrong, draft.wrongMore];
  const clean = cleanQuestion({ id: draft.id ?? "new", question: draft.question, answers, fact: draft.fact });
  const full = questions.length >= MAX_FAMILY_QUESTIONS && !draft.id;
  const save = () => {
    if (!clean) return;
    const next = { ...clean, id: draft.id ?? newNoteId() };
    runAction(familyQuizRecord.change((previous) => ({
      ...previous,
      questions: previous.questions.some((item) => item.id === next.id)
        ? previous.questions.map((item) => (item.id === next.id ? next : item))
        : [...previous.questions, next],
    })).then(() => setDraft(EMPTY)));
  };
  const edit = ({ id, question, answers: [right, wrong, wrongMore = ""], fact }: FamilyQuestion) => setDraft({ id, question, right, wrong, wrongMore, fact });
  const remove = (question: FamilyQuestion) => confirmDestructive({
    title: t("familyQuiz.removeTitle"),
    message: question.question,
    cancelLabel: t("common.cancel"),
    confirmLabel: t("homeVoices.remove"),
    onConfirm: () => {
      if (draft.id === question.id) setDraft(EMPTY);
      runAction(familyQuizRecord.change((previous) => ({ ...previous, questions: previous.questions.filter((item) => item.id !== question.id) })));
    },
  });
  const field = (name: Exclude<keyof Draft, "id">, label: string, maxLength: number, placeholder?: string) => (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
      <TextInput
        testID={`family-quiz-${name}`}
        accessibilityLabel={label}
        value={draft[name]}
        onChangeText={(value) => setDraft((previous) => ({ ...previous, [name]: value }))}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        maxLength={maxLength}
        multiline={name === "question" || name === "fact"}
        style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
      />
    </View>
  );
  return (
    <>
      <VillageCard>
        <Text style={[villageStyles.small, { color: colors.muted }]}>{t("familyQuiz.text")}</Text>
        {full ? <Text testID="family-quiz-full" style={[villageStyles.small, { color: colors.foreground }]}>{t("familyQuiz.full", { max: MAX_FAMILY_QUESTIONS })}</Text> : (
          <>
            {field("question", t("familyQuiz.question"), MAX_FAMILY_QUESTION, t("familyQuiz.questionPlaceholder"))}
            {field("right", t("familyQuiz.right"), MAX_FAMILY_ANSWER)}
            {field("wrong", t("familyQuiz.wrong"), MAX_FAMILY_ANSWER)}
            {field("wrongMore", t("familyQuiz.wrongMore"), MAX_FAMILY_ANSWER)}
            {field("fact", t("familyQuiz.fact"), MAX_FAMILY_FACT)}
            {answersRepeated(answers) ? <Text testID="family-quiz-same" accessibilityRole="alert" style={[villageStyles.small, { color: colors.error }]}>{t("familyQuiz.same")}</Text> : null}
            <VillageButton testID="family-quiz-save" icon={draft.id ? "check" : "add"} label={t(draft.id ? "familyQuiz.save" : "familyQuiz.add")} disabled={!clean} onPress={save} />
            {draft.id ? <VillageButton testID="family-quiz-cancel" secondary label={t("common.cancel")} onPress={() => setDraft(EMPTY)} /> : null}
          </>
        )}
      </VillageCard>
      {questions.length ? questions.map((question) => (
        <VillageCard key={question.id}>
          <Text testID={`family-question-${question.id}`} style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>{question.question}</Text>
          <Text style={[villageStyles.small, { color: colors.foreground }]}>{t("familyQuiz.answerIs", { answer: question.answers[0] })}</Text>
          <Text style={[villageStyles.small, { color: colors.muted }]}>{question.answers.slice(1).join(" · ")}</Text>
          <View style={villageStyles.row}>
            <VillageButton secondary icon="edit" label={t("familyQuiz.change")} accessibilityLabel={t("familyQuiz.edit", { text: question.question })} onPress={() => edit(question)} />
            <VillageButton secondary icon="delete-outline" label={t("homeVoices.remove")} accessibilityLabel={t("familyQuiz.remove", { text: question.question })} onPress={() => remove(question)} />
          </View>
        </VillageCard>
      )) : <Text testID="family-quiz-empty" style={[villageStyles.small, { color: colors.muted }]}>{t("familyQuiz.empty")}</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
});
