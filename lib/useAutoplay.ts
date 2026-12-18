"use client";

import { useEffect, useRef, type RefObject } from "react";

/** True when the visitor has asked for less motion, in the system settings or with the site's own switch. */
export const motionOff = () =>
  document.documentElement.dataset.motion === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Calls `tick` every `ms` while `ref` is on screen. It waits while the mouse is over the element,
 * while something inside it has keyboard focus, while the tab is hidden, and while motion is off.
 */
export function useAutoplay(ref: RefObject<HTMLElement | null>, tick: () => void, ms: number, enabled = true) {
  const latest = useRef(tick);
  useEffect(() => {
    latest.current = tick;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let visible = false;
    let held = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    const enter = (e: PointerEvent) => e.pointerType === "mouse" && (held = true);
    const hold = () => (held = true);
    const release = () => (held = false);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", release);
    el.addEventListener("focusin", hold);
    el.addEventListener("focusout", release);
    const id = setInterval(() => {
      if (visible && !held && !document.hidden && !motionOff()) latest.current();
    }, ms);
    return () => {
      clearInterval(id);
      io.disconnect();
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", release);
      el.removeEventListener("focusin", hold);
      el.removeEventListener("focusout", release);
    };
  }, [ref, ms, enabled]);
}
