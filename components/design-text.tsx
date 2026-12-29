import { forwardRef, type ElementRef } from "react";
import { Platform, StyleSheet, Text as NativeText, type TextProps } from "react-native";

import { useLookLocale } from "@/contexts/locale-look-context";
import { useLegibleFont } from "@/contexts/reading-context";
import { fontFor, readingDirection } from "@/lib/locale-look";

export const DesignText = forwardRef<ElementRef<typeof NativeText>, TextProps>(
  function DesignText({ style, ...props }, ref) {
    const legible = useLegibleFont();
    const locale = useLookLocale();
    const flat = StyleSheet.flatten(style);
    const strong = Number(flat?.fontWeight) >= 800;
    const heading = strong && (flat?.fontSize ?? 0) >= 22;
    // The high-legibility font (voce 74) replaces the app's own fonts, not the ones of artwork.
    const appFont = !flat?.fontFamily || flat.fontFamily.startsWith("Brushlings");
    const role = flat?.fontFamily === "BrushlingsDisplay" || (!flat?.fontFamily && heading)
      ? "display"
      : flat?.fontFamily === "BrushlingsBlack" || (legible ? strong : !flat?.fontFamily && strong)
        ? "black"
        : "body";
    const family = appFont ? fontFor(locale, role, legible) : flat?.fontFamily ?? null;
    // The phone's own font has real weights; letters that join up must not be spaced out.
    const look = family
      ? { fontFamily: family, fontWeight: "normal" as const }
      : { fontFamily: undefined, fontWeight: role === "body" ? ("600" as const) : ("800" as const), letterSpacing: 0 };
    // Numbers and texts that begin with a name in Latin letters also start from the right.
    const rtl = readingDirection(locale) === "rtl";
    const web = rtl && Platform.OS === "web" ? { dir: "rtl" } : null;
    return (
      <NativeText
        {...props}
        {...web}
        ref={ref}
        style={[style, look, rtl && !web ? { writingDirection: "rtl" } : null]}
      />
    );
  },
);
