import { Tabs } from "expo-router";

import { ApprovedTabBar } from "@/components/approved-tab-bar";
import { useI18n } from "@/contexts/locale-context";

/**
 * Four destinations (from PR #10): Today, World, Rewards and Family. Every other screen opens
 * from one of them and is kept out of the bar.
 */
export default function TabLayout() {
  const { t } = useI18n();
  return (
    <Tabs
      // Hidden screens (habitat, backup, settings…) go back to where they were opened from.
      backBehavior="history"
      tabBar={(props) => <ApprovedTabBar {...props} />}
      screenOptions={{ headerShown: false, animation: "none" }}
    >
      <Tabs.Screen name="index" options={{ title: t("tabs.today") }} />
      <Tabs.Screen name="collection" options={{ title: t("tabs.world") }} />
      <Tabs.Screen name="rewards" options={{ title: t("tabs.rewards") }} />
      <Tabs.Screen name="parent" options={{ title: t("tabs.family") }} />
      <Tabs.Screen name="explore" options={{ href: null }} />
      <Tabs.Screen name="habitat" options={{ href: null }} />
      <Tabs.Screen name="missions" options={{ href: null }} />
      <Tabs.Screen name="backup" options={{ href: null }} />
      <Tabs.Screen name="hardware-test" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="history" options={{ href: null }} />
      <Tabs.Screen name="device" options={{ href: null }} />
      <Tabs.Screen name="quiz" options={{ href: null }} />
      <Tabs.Screen name="tooth-names" options={{ href: null }} />
      <Tabs.Screen name="museum" options={{ href: null }} />
      <Tabs.Screen name="dentist-visit" options={{ href: null }} />
      <Tabs.Screen name="braces" options={{ href: null }} />
      <Tabs.Screen name="garden" options={{ href: null }} />
      <Tabs.Screen name="bubble-lab" options={{ href: null }} />
      <Tabs.Screen name="square" options={{ href: null }} />
      <Tabs.Screen name="library" options={{ href: null }} />
      <Tabs.Screen name="tooth-mouse" options={{ href: null }} />
      <Tabs.Screen name="babysitter" options={{ href: null }} />
      <Tabs.Screen name="album" options={{ href: null }} />
      <Tabs.Screen name="reports" options={{ href: null }} />
      <Tabs.Screen name="dental-booklet" options={{ href: null }} />
      <Tabs.Screen name="siblings" options={{ href: null }} />
      <Tabs.Screen name="grown-ups" options={{ href: null }} />
      <Tabs.Screen name="new-phone" options={{ href: null }} />
      <Tabs.Screen name="family-quiz" options={{ href: null }} />
      <Tabs.Screen name="home-voices" options={{ href: null }} />
      <Tabs.Screen name="first-aid" options={{ href: null }} />
      <Tabs.Screen name="family-stories" options={{ href: null }} />
      <Tabs.Screen name="habit" options={{ href: null }} />
      <Tabs.Screen name="birthday" options={{ href: null }} />
      <Tabs.Screen name="brushing-guide" options={{ href: null }} />
      <Tabs.Screen name="treatments" options={{ href: null }} />
      <Tabs.Screen name="courage" options={{ href: null }} />
      <Tabs.Screen name="overview" options={{ href: null }} />
      <Tabs.Screen name="year" options={{ href: null }} />
      <Tabs.Screen name="cure" options={{ href: null }} />
      <Tabs.Screen name="health-card" options={{ href: null }} />
      <Tabs.Screen name="day-share" options={{ href: null }} />
      <Tabs.Screen name="licence" options={{ href: null }} />
      <Tabs.Screen name="plaque-test" options={{ href: null }} />
      <Tabs.Screen name="snack-diary" options={{ href: null }} />
      <Tabs.Screen name="brush-modes" options={{ href: null }} />
      <Tabs.Screen name="tantrum" options={{ href: null }} />
      <Tabs.Screen name="plush-dentist" options={{ href: null }} />
      <Tabs.Screen name="time-capsule" options={{ href: null }} />
      <Tabs.Screen name="my-monster" options={{ href: null }} />
      <Tabs.Screen name="treasure-hunt" options={{ href: null }} />
      <Tabs.Screen name="day-riddle" options={{ href: null }} />
      <Tabs.Screen name="creature-visits" options={{ href: null }} />
      <Tabs.Screen name="puppet-theatre" options={{ href: null }} />
      <Tabs.Screen name="skip-diary" options={{ href: null }} />
      <Tabs.Screen name="world-tour" options={{ href: null }} />
      <Tabs.Screen name="village-paper" options={{ href: null }} />
      <Tabs.Screen name="moon-trip" options={{ href: null }} />
      <Tabs.Screen name="comics" options={{ href: null }} />
    </Tabs>
  );
}
