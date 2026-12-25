import { FlexWidget, TextWidget } from "react-native-android-widget";

import type { WidgetView } from "@/lib/widget-summary";

/**
 * Home-screen widget on Android (voce 42): the child's streak and the next brushing. A tap opens
 * sparklybrush://start, which starts the guided timer. iOS needs a WidgetKit extension.
 */
export function StreakWidget({ view }: { view: WidgetView }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: "sparklybrush://start" }}
      style={{
        height: "match_parent",
        width: "match_parent",
        backgroundColor: "#FFF4C9",
        borderRadius: 24,
        padding: 14,
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <TextWidget text={view.title} style={{ fontSize: 14, color: "#56617D", fontWeight: "700" }} />
      <TextWidget text={view.streak} style={{ fontSize: 26, color: "#17213A", fontWeight: "900" }} />
      <TextWidget text={view.next} style={{ fontSize: 14, color: "#17213A" }} />
      <TextWidget text={view.tap} style={{ fontSize: 12, color: "#2457D6", fontWeight: "700" }} />
    </FlexWidget>
  );
}
