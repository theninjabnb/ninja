"use client";

import { useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import sealed from "@/public/images/hero/chamber-sealed.webp";
import opened from "@/public/images/hero/chamber-open.webp";
import { useLang } from "@/lib/lang";
import { useAutoplay } from "@/lib/useAutoplay";

const HEADLINE = {
  en: ["The", "first", "block", "shouldn\u2019t", "decide", "who", "wins."],
  zh: ["\u7b2c\u4e00\u4e2a\u533a\u5757\uff0c", "\u4e0d\u8be5\u51b3\u5b9a", "\u8c01\u8d62\u3002"],
};

export function Hero() {
  const [open, setOpen] = useState(false);
  const [auto, setAuto] = useState(true);
  const lang = useLang();
  const ref = useRef<HTMLElement>(null);
  // Opens and closes by itself until the visitor takes over with the button.
  useAutoplay(ref, () => setOpen((o) => !o), 4600, auto);
  return (
    <section
      className="hero"
      ref={ref}
      onPointerMove={(e) => {
        // The star leans a little towards the pointer.
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", String(((e.clientX - r.left) / r.width - 0.5) * 2));
        e.currentTarget.style.setProperty("--my", String(((e.clientY - r.top) / r.height - 0.5) * 2));
      }}
    >
      <div className="hero-art" data-open={open}>
        <div className="hero-tilt">
          <Image src={sealed} alt={open ? "" : "A black four-point throwing star with a yellow edge and a yellow diamond at its centre"} preload fetchPriority="high" sizes="(min-width: 901px) 84vw, 170vw" />
          <Image src={opened} alt={open ? "The same star split into four blades, showing a golden core" : ""} sizes="(min-width: 901px) 84vw, 170vw" />
        </div>
      </div>
      <div className="wrap hero-copy">
        <h1>
          {HEADLINE[lang].map((w, i) => (
            <span key={`${lang}${i}`} className="w" data-keep style={{ "--i": i } as CSSProperties}>
              {w}
              {lang === "en" ? " " : ""}
            </span>
          ))}
        </h1>
        <p className="lede">Ninja keeps every bid hidden until the window shuts, then settles everyone at one price on BNB Chain.</p>
        <div className="btn-row">
          <Link href="/launches" className="btn">
            Explore launches
          </Link>
          <Link href="/how-it-works" className="btn btn-ghost">
            How it works
          </Link>
        </div>
      </div>
      <button type="button" className="hero-toggle" aria-pressed={open} onClick={() => { setAuto(false); setOpen(!open); }}>
        {open ? "Close the star" : "Open the star"}
      </button>
    </section>
  );
}
