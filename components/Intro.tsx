"use client";

import { useEffect, useState } from "react";
import { EYES } from "@/lib/eyes";

let played = false;

/** A one-second opening on the first visit to the home page: the logo's eyes open in the dark, then the page is unveiled. */
export function Intro() {
  const [show] = useState(() => !played);
  useEffect(() => {
    played = true;
  }, []);
  if (!show) return null;
  return (
    <div className="intro" aria-hidden="true">
      <svg viewBox="10 38 80 28">
        <path d={EYES} />
      </svg>
    </div>
  );
}
