import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { ComponentProps } from "react";

import { useIsRtl } from "@/contexts/locale-look-context";

type IconProps = ComponentProps<typeof MaterialIcons>;
export type IconName = IconProps["name"];

/** Icons that point along the reading direction; clocks, media and check marks are never mirrored. */
const DIRECTIONAL = /^(arrow-(back|forward)|chevron-(left|right)|keyboard-(double-)?arrow-(left|right)|undo|send|menu-book|trending-(up|down))/;

/** The Material icons, mirrored where the language is read from right to left. */
export default function AppIcon({ style, ...props }: IconProps) {
  const mirrored = useIsRtl() && DIRECTIONAL.test(String(props.name));
  return <MaterialIcons {...props} style={mirrored ? [style, { transform: [{ scaleX: -1 }] }] : style} />;
}
