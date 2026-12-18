"use client";

import { useRef, useState } from "react";
import { useAutoplay } from "@/lib/useAutoplay";

const TABS = ["Commitment", "Reveal", "After settlement"] as const;
type Vis = "public" | "sealed" | "none";
// Visibility of each field in the three phases. "none" means the value does not exist yet.
const FIELDS: { name: string; value: string; vis: [Vis, Vis, Vis]; notes: [string, string, string] }[] = [
  { name: "Wallet address", value: "Wallet C", vis: ["public", "public", "public"], notes: ["Always public", "Always public", "Always public"] },
  { name: "Deposit tier", value: "2.00 BNB", vis: ["public", "public", "public"], notes: ["Shows the most this buyer could bid", "Public", "Public"] },
  { name: "Commitment hash", value: "0x9f2c…e41b", vis: ["public", "public", "public"], notes: ["Public, reveals no amount", "Used to check the reveal", "Public"] },
  { name: "Total deposits", value: "6.00 BNB", vis: ["public", "public", "public"], notes: ["Public, not the same as demand", "Public", "Public"] },
  { name: "Intended purchase", value: "1.60 BNB", vis: ["sealed", "public", "public"], notes: ["Only the buyer knows", "Public once this buyer reveals", "Public"] },
  { name: "Revealed demand", value: "4.15 BNB", vis: ["none", "public", "public"], notes: ["Does not exist yet", "Grows with each reveal", "Final"] },
  { name: "Settlement price", value: "0.0000000100 BNB", vis: ["none", "none", "public"], notes: ["Nobody knows it yet", "Waits for reveals to close", "One price for everyone"] },
  { name: "Token entitlement", value: "115,662,650", vis: ["none", "none", "public"], notes: ["Depends on the price", "Depends on the price", "Anyone can recompute it"] },
];

export function Privacy() {
  const [t, setT] = useState(0);
  const [auto, setAuto] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  useAutoplay(ref, () => setT((v) => (v + 1) % TABS.length), 4800, auto);
  return (
    <div className="privacy" ref={ref}>
      <div className="tabs" role="group" aria-label="Launch phase" onClickCapture={() => setAuto(false)}>
        {TABS.map((k, i) => (
          <button key={k} type="button" aria-pressed={i === t} onClick={() => setT(i)}>
            {k}
          </button>
        ))}
      </div>
      <dl className="ledger num" aria-live={auto ? "off" : "polite"} key={t}>
        {FIELDS.map((f) => (
          <div key={f.name} data-vis={f.vis[t]}>
            <dt>{f.name}</dt>
            <dd>
              {f.vis[t] === "public" ? f.value : <span className="veil">{f.vis[t] === "sealed" ? "Hidden" : "Not set"}</span>}
              <small>{f.notes[t]}</small>
            </dd>
          </div>
        ))}
      </dl>
      <p className="small muted">
        Example values. Wallets are never anonymous here: addresses, deposits and timing stay visible throughout. An amount that is
        never revealed stays hidden, and that buyer receives a refund instead of tokens.
      </p>
    </div>
  );
}
