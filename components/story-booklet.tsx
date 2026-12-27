import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { NumberedSteps } from "@/components/numbered-steps";
import { VillageButton } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { CREATURE_EMOJI } from "@/lib/avatar";
import { cleanLine } from "@/lib/dental-notes";
import type { FamilyStory } from "@/lib/family-stories";
import { canSharePdf, printSheet, shareSheet } from "@/lib/print";
import { storyBookletHtml } from "@/lib/story-booklet";

const MAX_AUTHOR = 40;

/** One of the family's stories as a booklet to print, fold and draw on, signed by the child. */
export function StoryBooklet({ story }: { story: FamilyStory }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const child = useChildName();
  const [written, setWritten] = useState<string | null>(null);
  const author = written ?? child;
  const html = () => {
    const name = cleanLine(author, MAX_AUTHOR);
    const date = formatDate(new Date(), { month: "long", year: "numeric" });
    return storyBookletHtml(
      story,
      name,
      CREATURE_EMOJI[story.hero],
      { by: t("storyBook.by", { name }), draw: t("storyBook.draw"), end: t("storyBook.end"), back: t("storyBook.back", { date }) },
      canSharePdf ? "page" : "pt",
    );
  };
  return (
    <View testID={`story-book-${story.id}`} style={styles.stack}>
      <Text style={[styles.label, { color: colors.foreground }]}>{t("storyBook.author")}</Text>
      <TextInput
        testID="story-book-author"
        accessibilityLabel={t("storyBook.author")}
        value={author}
        onChangeText={setWritten}
        maxLength={MAX_AUTHOR}
        style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
      />
      <NumberedSteps testID="story-book-steps" steps={[t("storyBook.step.1"), t("storyBook.step.2"), t("storyBook.step.3"), t("storyBook.step.4"), t("storyBook.step.5")]} />
      <VillageButton testID="story-book-print" icon="print" label={t("storyBook.print")} onPress={() => runAction(printSheet(html()))} />
      {canSharePdf ? (
        <VillageButton testID="story-book-pdf" secondary icon="picture-as-pdf" label={t("storyBook.pdf")} onPress={() => runAction(shareSheet(html(), `${t("storyBook.fileName")}.pdf`, story.title))} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
});
