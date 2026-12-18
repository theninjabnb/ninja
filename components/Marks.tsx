import type { Phase } from "@/lib/demo";

// Outline of the star used by the artwork and the phase glyphs. The brand logo is public/brand/ninja.svg.
const STAR =
  "M49.14 4.24Q50.00 2.00 51.07 4.15L67.16 36.46Q68.23 38.61 70.47 39.46L95.76 49.14Q98.00 50.00 95.85 51.07L63.54 67.16Q61.39 68.23 60.54 70.47L50.86 95.76Q50.00 98.00 48.93 95.85L32.84 63.54Q31.77 61.39 29.53 60.54L4.24 50.86Q2.00 50.00 4.15 48.93L36.46 32.84Q38.61 31.77 39.46 29.53ZM40.35 49.15Q39.50 50.00 40.35 50.85L49.15 59.65Q50.00 60.50 50.85 59.65L59.65 50.85Q60.50 50.00 59.65 49.15L50.85 40.35Q50.00 39.50 49.15 40.35Z";

/** The four-point star on its own, in the colour of the surrounding text. */
export function Star({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="star">
      <path d={STAR} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

const at = (deg: number, r: number, push = 0, dir = 0) => {
  const a = (deg * Math.PI) / 180;
  const d = (dir * Math.PI) / 180;
  return `${(50 + r * Math.sin(a) + push * Math.sin(d)).toFixed(1)} ${(50 - r * Math.cos(a) - push * Math.cos(d)).toFixed(1)}`;
};
/** One blade of the star, pushed outwards from the centre by `push`. */
const blade = (k: number, push: number) => {
  const dir = 90 * k + 13;
  return `M${at(90 * k, 48, push, dir)}L${at(90 * k + 58, 21.5, push, dir)}L${at(90 * k - 32, 21.5, push, dir)}Z`;
};
const blades = (push: number) => [0, 1, 2, 3].map((k) => blade(k, push)).join("");
const core = (r: number) => `M${[0, 1, 2, 3].map((k) => at(90 * k, r)).join("L")}Z`;

// Commit: the star shut solid. Reveal: its centre opens. Settle: four equal blades apart. Open: the core is out.
const PHASE_PATHS = [
  blades(0) + core(24),
  STAR,
  blades(9),
  blades(11) + core(15),
];

/** Lifecycle glyph built from the star's blades and diamond core. */
export function PhaseMark({ phase, size = 28 }: { phase: Phase; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-10 -10 120 120" aria-hidden="true" className="phase-mark">
      <path d={PHASE_PATHS[phase]} fill="currentColor" fillRule={phase === 1 ? "evenodd" : "nonzero"} strokeLinejoin="round" stroke="currentColor" strokeWidth={phase === 1 ? 0 : 3} />
    </svg>
  );
}
