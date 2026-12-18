"use client";

import Image from "next/image";
import Link from "next/link";
import closing from "@/public/images/campaign/closing.webp";

/** Final call to action. A soft light follows the pointer across the dark scene. */
export function Closing() {
  return (
    <section
      className="closing"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--sx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--sy", `${e.clientY - r.top}px`);
      }}
    >
      <Image src={closing} alt="" sizes="100vw" />
      <div className="wrap">
        <h2>Launch on rules, not speed.</h2>
        <div className="btn-row">
          <Link href="/create" className="btn btn-yellow">
            Create a launch
          </Link>
          <Link href="/how-it-works" className="btn btn-ghost">
            Explore the mechanism
          </Link>
        </div>
      </div>
    </section>
  );
}
