import { forwardRef, type ElementRef } from "react";
import { Platform, TextInput as NativeTextInput, type TextInputProps } from "react-native";

import { useIsRtl } from "@/contexts/locale-look-context";

/** The text box of the app: in Arabic an empty box already starts from the right. `code`: always left to right. */
export const TextInput = forwardRef<ElementRef<typeof NativeTextInput>, TextInputProps & { code?: boolean }>(
  function TextInput({ code = false, style, ...props }, ref) {
    const rtl = useIsRtl();
    const web = Platform.OS === "web" && (rtl || code) ? { dir: code ? "ltr" : "rtl" } : null;
    const native = Platform.OS !== "web" && rtl ? { textAlign: code ? ("left" as const) : ("right" as const) } : null;
    return <NativeTextInput {...props} {...web} ref={ref} style={native ? [native, style] : style} />;
  },
);
