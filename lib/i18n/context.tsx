"use client";

import { createContext, useSyncExternalStore, type ReactNode } from "react";
import type { Locale, Translations } from "./types";
import { en, zh } from "./dictionaries";

const STORAGE_KEY = "erc8010-locale";
const dictionaries = { en, zh };
let inMemoryLocale: Locale | undefined;

function getLocale(): Locale {
  if (inMemoryLocale) return inMemoryLocale;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "zh") return stored;
  } catch {
    // Private browsing may block localStorage.
  }
  return navigator.language.startsWith("zh") ? "zh" : "en";
}

function setLocale(next: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, next);
    inMemoryLocale = undefined;
  } catch {
    inMemoryLocale = next;
  }
  window.dispatchEvent(new Event(STORAGE_KEY));
}

function subscribe(listener: () => void) {
  window.addEventListener(STORAGE_KEY, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(STORAGE_KEY, listener);
    window.removeEventListener("storage", listener);
  };
}

export interface I18nContextValue {
  locale: Locale;
  t: Translations;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
}

export const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore<Locale>(subscribe, getLocale, () => "en");
  const toggleLocale = () => setLocale(locale === "en" ? "zh" : "en");

  return (
    <I18nContext.Provider value={{ locale, t: dictionaries[locale], setLocale, toggleLocale }}>
      {children}
    </I18nContext.Provider>
  );
}
