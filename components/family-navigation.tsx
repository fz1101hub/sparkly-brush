import MaterialIcons from "@/components/app-icon";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { useOptionalFamily } from "@/contexts/family-context-value";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";

/** The family tab's way into the screens that left the tab bar (from PR #10). */
export function FamilyNavigation() {
  const router = useRouter();
  const colors = useColors();
  const { t } = useI18n();
  const brothers = (useOptionalFamily()?.profiles.length ?? 0) > 1;
  const items = [
    ...(brothers ? [{ title: t("overview.title"), icon: "diversity-3", route: "/(tabs)/overview", testID: "family-nav-overview" } as const] : []),
    { title: t("family.nav.profilesThemes"), icon: "palette", route: "/(tabs)/settings", testID: "family-nav-settings" },
    { title: t("tabs.toothbrush"), icon: "bluetooth", route: "/(tabs)/device", testID: "family-nav-device" },
    { title: t("tabs.history"), icon: "history", route: "/(tabs)/history", testID: "family-nav-history" },
    { title: t("family.nav.backup"), icon: "backup", route: "/(tabs)/backup", testID: "family-nav-backup" },
    { title: t("babysitter.open"), icon: "family-restroom", route: "/(tabs)/babysitter", testID: "family-nav-babysitter" },
    { title: t("firstAid.title"), icon: "medical-services", route: "/(tabs)/first-aid", testID: "family-nav-first-aid" },
    { title: t("dayShare.title"), icon: "sync-alt", route: "/(tabs)/day-share", testID: "family-nav-day-share" },
    { title: t("cure.title"), icon: "medication", route: "/(tabs)/cure", testID: "family-nav-cure" },
    { title: t("health.title"), icon: "badge", route: "/(tabs)/health-card", testID: "family-nav-health" },
    { title: t("brushGuide.title"), icon: "escalator-warning", route: "/(tabs)/brushing-guide", testID: "family-nav-brush-guide" },
    { title: t("reports.open"), icon: "print", route: "/(tabs)/reports", testID: "family-nav-reports" },
    { title: t("booklet.open"), icon: "menu-book", route: "/(tabs)/dental-booklet", testID: "family-nav-booklet" },
    { title: t("year.title"), icon: "celebration", route: "/(tabs)/year", testID: "family-nav-year" },
    { title: t("together.siblings.title"), icon: "groups", route: "/(tabs)/siblings", testID: "family-nav-siblings" },
    { title: t("guest.name"), icon: "waving-hand", route: "/(tabs)/siblings?guest=1", testID: "family-nav-guest" },
    { title: t("grownUps.title"), icon: "person", route: "/(tabs)/grown-ups", testID: "family-nav-grown-ups" },
    { title: t("familyQuiz.title"), icon: "quiz", route: "/(tabs)/family-quiz", testID: "family-nav-quiz" },
    { title: t("hunt.title"), icon: "map", route: "/(tabs)/treasure-hunt", testID: "family-nav-hunt" },
    { title: t("skip.title"), icon: "nights-stay", route: "/(tabs)/skip-diary", testID: "family-nav-skip" },
    { title: t("habit.title"), icon: "child-care", route: "/(tabs)/habit", testID: "family-nav-habit" },
    { title: t("familyStories.title"), icon: "auto-stories", route: "/(tabs)/family-stories", testID: "family-nav-stories" },
    { title: t("homeVoices.title"), icon: "record-voice-over", route: "/(tabs)/home-voices", testID: "family-nav-voices" },
    { title: t("newPhone.title"), icon: "phonelink-setup", route: "/(tabs)/new-phone", testID: "family-nav-new-phone" },
  ] as const;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
      {items.map((item) => (
        <Pressable
          key={item.route}
          testID={item.testID}
          accessibilityRole="button"
          accessibilityLabel={item.title}
          onPress={() => router.push(item.route)}
          style={({ pressed }) => ({
            flexGrow: 1,
            flexBasis: "45%",
            minHeight: 76,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            alignItems: "center",
            justifyContent: "center",
            padding: 12,
            gap: 6,
            opacity: pressed ? 0.84 : 1,
          })}
        >
          <MaterialIcons accessible={false} name={item.icon} size={26} color={colors.primary} />
          <Text style={{ color: colors.foreground, fontFamily: "BrushlingsBlack", fontSize: 15, textAlign: "center" }}>
            {item.title}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
