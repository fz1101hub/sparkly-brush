import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { collectorEmoji, mousePostHtml } from "@/lib/mouse-post";
import { canSharePdf, printSheet, shareSheet } from "@/lib/print";

/** The letter of who collects the baby teeth, with the small box to fold, for one tooth. */
export function MousePost({ tooth, date }: { tooth: string; date: string }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale } = useI18n();
  const name = useChildName();
  const html = () => mousePostHtml(
    {
      hello: name ? t("mousePost.hello", { name }) : t("mousePost.helloAlone"),
      body: t("mousePost.body"),
      sign: t("mousePost.sign"),
      tooth: `${tooth} · ${date}`,
      box: t("mousePost.box"),
      fold: t("mousePost.fold"),
    },
    collectorEmoji(locale),
    t("print.direction"),
    canSharePdf ? "page" : "pt",
  );
  return (
    <View testID="mouse-post" style={styles.stack}>
      <Text style={[villageStyles.small, { color: colors.foreground }]}>{t("mousePost.text")}</Text>
      <VillageButton testID="mouse-post-print" icon="print" label={t("mousePost.print")} onPress={() => runAction(printSheet(html()))} />
      {canSharePdf ? <VillageButton testID="mouse-post-pdf" secondary icon="picture-as-pdf" label={t("storyBook.pdf")} onPress={() => runAction(shareSheet(html(), `${t("mousePost.fileName")}.pdf`, t("mousePost.print")))} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ stack: { gap: 10 } });
