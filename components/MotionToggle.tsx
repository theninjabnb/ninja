"use client";

import { useEffect, useSyncExternalStore } from "react";

const KEY = "ninja-motion";
const EVENT = "ninja-motion-change";
const subscribe = (fn: () => void) => {
  addEventListener(EVENT, fn);
  return () => removeEventListener(EVENT, fn);
};
const isOff = () => document.documentElement.dataset.motion === "off";

function apply(off: boolean) {
  if (off) document.documentElement.dataset.motion = "off";
  else delete document.documentElement.dataset.motion;
  dispatchEvent(new Event(EVENT));
}

/** Site-wide switch for everything that moves by itself. The choice is remembered on this device. */
export function MotionToggle() {
  const off = useSyncExternalStore(subscribe, isOff, () => false);
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === "off") apply(true);
    } catch {}
  }, []);
  return (
    <button
      type="button"
      className="motion-toggle"
      aria-pressed={off}
      onClick={() => {
        apply(!off);
        try {
          localStorage.setItem(KEY, off ? "on" : "off");
        } catch {}
      }}
    >
      {off ? "Play animations" : "Pause animations"}
    </button>
  );
}
