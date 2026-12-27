import { HabitCalendar } from "@/components/habit-calendar";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** «Addio al ciuccio o al pollice»: the child sees the stars, the grown-ups set the steps. */
export default function HabitScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="habit-screen" eyebrow={t("tabs.family")} title={t("habit.title")}>
      <HabitCalendar />
    </VillageScreen>
  );
}
