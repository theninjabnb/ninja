"use client";

import { useEffect } from "react";
import { savedLang, setLang, useLang } from "@/lib/lang";

const SKIP = new Set(["SCRIPT", "STYLE", "PRE", "CODE", "TEXTAREA", "NOSCRIPT"]);
const skipped = (n: Node) => {
  for (let p = n.parentElement; p; p = p.parentElement) {
    if (SKIP.has(p.tagName) || p.hasAttribute("data-keep")) return true;
  }
  return false;
};

/**
 * Resolves once React has taken over every element in the page. Changing text before that point
 * makes React see a page that differs from what the server sent, and it throws the content away.
 * React tags each element it has taken over with a private property, which is what this looks for.
 */
function ready(): Promise<void> {
  return new Promise((done) => {
    const started = performance.now();
    const check = () => {
      const probe = document.querySelector(".lang-toggle");
      const tag = probe && Object.keys(probe).find((k) => k.startsWith("__reactFiber$"));
      const live = tag && Array.from(document.querySelectorAll("main *, footer *")).every((el) => tag in el);
      if (live || performance.now() - started > 8000) done();
      else setTimeout(check, 60);
    };
    check();
  });
}

/**
 * Shows the site in Chinese by swapping the text on the page for its translation in lib/zh.ts.
 * Pages are written once, in English. Text with no translation stays in English.
 */
export function Translator() {
  const lang = useLang();

  useEffect(() => {
    const saved = savedLang();
    if (saved === "zh") setLang("zh", false);
  }, []);

  useEffect(() => {
    if (lang !== "zh") return;
    const source = new Map<Text, string>();
    const shown = new Map<Text, string>();
    let translate: ((text: string) => string | null) | null = null;
    let watch: MutationObserver | null = null;
    let stopped = false;

    const swap = (node: Text) => {
      const now = node.nodeValue ?? "";
      if (shown.get(node) === now) return; // already ours
      if (!translate || skipped(node)) return;
      const zh = translate(now);
      if (zh === null || zh === now) {
        source.delete(node);
        shown.delete(node);
        return;
      }
      source.set(node, now);
      shown.set(node, zh);
      node.nodeValue = zh;
    };
    const sweep = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) return swap(root as Text);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) swap(n as Text);
    };

    // The dictionary is large, so it is fetched only when Chinese is chosen.
    void Promise.all([import("@/lib/zh"), ready()]).then(([m]) => {
      if (stopped) return;
      translate = m.translate;
      sweep(document.body);
      watch = new MutationObserver((list) => {
        for (const mu of list) {
          if (mu.type === "characterData") swap(mu.target as Text);
          else mu.addedNodes.forEach(sweep);
        }
      });
      watch.observe(document.body, { subtree: true, childList: true, characterData: true });
    });

    return () => {
      stopped = true;
      watch?.disconnect();
      for (const [node, en] of source) {
        if (node.isConnected && node.nodeValue === shown.get(node)) node.nodeValue = en;
      }
    };
  }, [lang]);

  return null;
}
