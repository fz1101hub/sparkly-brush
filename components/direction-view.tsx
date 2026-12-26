import { Platform, View, type ViewProps } from "react-native";

import type { ReadingDirection } from "@/lib/locale-look";

/**
 * A box read in a fixed direction whatever the phone's language. The root of the app uses the one
 * of the app language; drawings, times and codes stay "ltr", or a tooth would change side.
 */
export function DirectionView({ direction, style, ...props }: ViewProps & { direction: ReadingDirection }) {
  const web = Platform.OS === "web" ? { dir: direction } : null;
  return <View {...props} {...web} style={web ? style : [style, { direction }]} />;
}
