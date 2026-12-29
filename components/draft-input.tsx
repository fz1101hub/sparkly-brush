import { useCallback, useEffect, useRef, useState } from "react";
import type { TextInputProps } from "react-native";

import { TextInput } from "@/components/app-text-input";

const PAUSE_MS = 400;

/**
 * A text box that saves by itself: after a short pause, when it is left and when the page closes.
 * What is typed stays as it is while typing, also when the saved text is a tidied one.
 */
export function DraftInput({ value, onSave, ...props }: Omit<TextInputProps, "value" | "onChangeText"> & { value: string; onSave: (text: string) => void }) {
  const [text, setText] = useState(value);
  const waiting = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const save = useRef(onSave);
  useEffect(() => {
    save.current = onSave;
  });
  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (waiting.current === null) return;
    const latest = waiting.current;
    waiting.current = null;
    save.current(latest);
  }, []);
  useEffect(() => flush, [flush]);
  return (
    <TextInput
      {...props}
      value={text}
      onBlur={flush}
      onChangeText={(next) => {
        setText(next);
        waiting.current = next;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(flush, PAUSE_MS);
      }}
    />
  );
}
