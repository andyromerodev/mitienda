"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Palette, Sun } from "lucide-react";
import { nextPreference, parsePreference, resolveTheme, type ThemePreference } from "../domain/theme-preference";
import { STOREFRONT_ID, STORAGE_KEY } from "./theme-script";

/** Storefront theme. Theme classes go on the storefront wrapper, never on <html>. */

const listeners = new Set<() => void>();
/** Used when storage is blocked. */
let memory: string | null = null;

function read(): ThemePreference {
  try {
    return parsePreference(localStorage.getItem(STORAGE_KEY) ?? memory);
  } catch {
    return parsePreference(memory);
  }
}

function apply() {
  const el = document.getElementById(STOREFRONT_ID);
  if (!el) return;
  const systemDark = matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = resolveTheme(read(), systemDark);
  el.classList.toggle("dark", resolved === "dark");
  el.classList.toggle("sand", resolved === "sand");
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // The inline script does not run on client side navigation.
  apply();
  const media = matchMedia("(prefers-color-scheme: dark)");
  const refresh = () => {
    apply();
    listener();
  };
  media.addEventListener("change", refresh);
  window.addEventListener("storage", refresh);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", refresh);
    window.removeEventListener("storage", refresh);
  };
}

function save(preference: ThemePreference) {
  memory = preference;
  try {
    localStorage.setItem(STORAGE_KEY, preference);
  } catch {}
  apply();
  listeners.forEach((notify) => notify());
}

const OPTIONS = {
  system: { icon: Monitor, label: "automático" },
  light: { icon: Sun, label: "claro" },
  dark: { icon: Moon, label: "oscuro" },
  sand: { icon: Palette, label: "arena" },
};

/** One button that cycles automatic, light, dark and sand. */
export function ThemeToggle() {
  const preference = useSyncExternalStore<ThemePreference>(subscribe, read, () => "system");
  const { icon: Icon, label } = OPTIONS[preference];
  const text = `Tema ${label}. Cambiar a ${OPTIONS[nextPreference(preference)].label}`;
  return (
    <button
      type="button"
      onClick={() => save(nextPreference(preference))}
      aria-label={text}
      title={text}
      className="hover:bg-muted focus-visible:ring-ring/50 inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-[3px] md:size-9"
    >
      <Icon className="size-5" aria-hidden />
    </button>
  );
}
