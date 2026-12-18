"use client";

import { useSyncExternalStore } from "react";

export type Lang = "en" | "zh";
const KEY = "ninja-lang";
const EVENT = "ninja-lang-change";

export const getLang = (): Lang => (document.documentElement.lang.startsWith("zh") ? "zh" : "en");

export function setLang(lang: Lang, remember = true) {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  if (remember) {
    try {
      localStorage.setItem(KEY, lang);
    } catch {}
  }
  dispatchEvent(new Event(EVENT));
}

export function savedLang(): Lang | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "zh" || v === "en" ? v : null;
  } catch {
    return null;
  }
}

const subscribe = (fn: () => void) => {
  addEventListener(EVENT, fn);
  return () => removeEventListener(EVENT, fn);
};

export const useLang = () => useSyncExternalStore(subscribe, getLang, (): Lang => "en");
