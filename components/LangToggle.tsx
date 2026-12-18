"use client";

import { setLang, useLang } from "@/lib/lang";

/** Switches the whole site between English and Chinese. The choice is remembered on this device. */
export function LangToggle() {
  const lang = useLang();
  return (
    <button type="button" className="lang-toggle" data-keep onClick={() => setLang(lang === "zh" ? "en" : "zh")} aria-label={lang === "zh" ? "Switch to English" : "切换到中文"} lang={lang === "zh" ? "en" : "zh-CN"}>
      {lang === "zh" ? "EN" : "中文"}
    </button>
  );
}
