export type ThemePreference = "system" | "light" | "dark" | "sand";
export type ResolvedTheme = "light" | "dark" | "sand";

export function parsePreference(raw: string | null): ThemePreference {
  return raw === "light" || raw === "dark" || raw === "sand" ? raw : "system";
}

export function resolveTheme(preference: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (preference === "system") return systemDark ? "dark" : "light";
  return preference;
}

export function isDark(preference: ThemePreference, systemDark: boolean): boolean {
  return resolveTheme(preference, systemDark) === "dark";
}

const ORDER: ThemePreference[] = ["system", "light", "dark", "sand"];

export function nextPreference(preference: ThemePreference): ThemePreference {
  return ORDER[(ORDER.indexOf(preference) + 1) % ORDER.length];
}
