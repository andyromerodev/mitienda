export type ThemePreference = "system" | "light" | "dark";

export function parsePreference(raw: string | null): ThemePreference {
  return raw === "light" || raw === "dark" ? raw : "system";
}

export function isDark(preference: ThemePreference, systemDark: boolean): boolean {
  return preference === "system" ? systemDark : preference === "dark";
}

const ORDER: ThemePreference[] = ["system", "light", "dark"];

export function nextPreference(preference: ThemePreference): ThemePreference {
  return ORDER[(ORDER.indexOf(preference) + 1) % ORDER.length];
}
