import { ComicStudio } from "@/components/comic-studio";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** Four pictures to put together, to read and to print. Free, also in the evening. */
export default function ComicsScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="comics-screen" eyebrow={t("village.library.title")} title={t("comic.title")}>
      <ComicStudio />
    </VillageScreen>
  );
}
