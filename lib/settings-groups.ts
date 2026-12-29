/** The settings are shown one group at a time instead of a single long page. */
export const SETTINGS_GROUPS = ["child", "brushing", "reminders", "app"] as const;
export type SettingsGroup = (typeof SETTINGS_GROUPS)[number];

export function settingsGroupOf(value: unknown): SettingsGroup {
  return SETTINGS_GROUPS.find((group) => group === value) ?? "child";
}
