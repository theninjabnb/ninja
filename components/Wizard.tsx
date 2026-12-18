"use client";

import { useState } from "react";
import Link from "next/link";
import { download } from "@/lib/kit";
import { fmt, fmtPrice, parseUnits } from "@/lib/settlement";

const FIELDS = {
  name: ["Token name", "", "text"],
  symbol: ["Symbol", "", "text"],
  link: ["Project website (optional)", "", "text"],
  supply: ["Total supply", "1000000000", "num"],
  sale: ["Tokens for sale", "500000000", "num"],
  pool: ["Tokens for liquidity", "400000000", "num"],
  commit: ["Commit window, hours", "24", "num"],
  reveal: ["Reveal window, hours", "12", "num"],
  cap: ["Raise cap, BNB", "50", "num"],
} as const;
type Key = keyof typeof FIELDS;

const STEPS: { title: string; hint: string; keys: Key[] }[] = [
  { title: "Identity", hint: "What buyers will recognise. Name and symbol become permanent.", keys: ["name", "symbol", "link"] },
  { title: "Economics", hint: "Whatever is not sold or pooled is your creator allocation, shown openly to buyers.", keys: ["supply", "sale", "pool"] },
  { title: "Rules", hint: "These lock when commitments open. Nobody can change them afterwards, including you.", keys: ["commit", "reveal", "cap"] },
  { title: "Review", hint: "Read every rule once more before it becomes permanent.", keys: [] },
];

export function Wizard() {
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [v, setV] = useState(() => Object.fromEntries(Object.entries(FIELDS).map(([k, f]) => [k, f[1]])) as Record<Key, string>);
  const n = (k: Key) => parseUnits(v[k]);

  const errors: Partial<Record<Key, string>> = {};
  if (!v.name.trim()) errors.name = "Give the token a name";
  if (!/^[A-Za-z0-9]{2,10}$/.test(v.symbol)) errors.symbol = "Use 2 to 10 letters or numbers";
  if (v.link && !/^https:\/\/\S+\.\S+/.test(v.link)) errors.link = "Start with https://";
  for (const k of ["supply", "sale", "pool", "commit", "reveal", "cap"] as const) if (!n(k)) errors[k] = "Enter a number above 0";
  if (!errors.supply && !errors.sale && !errors.pool && n("sale")! + n("pool")! > n("supply")!) errors.pool = "Sale and liquidity add up to more than the supply";

  const creator = errors.supply || errors.sale || errors.pool ? null : n("supply")! - n("sale")! - n("pool")!;
  const bad = STEPS[step].keys.some((k) => errors[k]);
  const complete = Object.keys(errors).length === 0;
  const show = (k: Key, unit = "") => (errors[k] ? "Not set" : `${FIELDS[k][2] === "num" ? fmt(n(k)!, 0) : v[k]}${unit}`);

  const summary: [string, string][] = [
    ["Token", errors.name ? "Not set" : `${v.name}${errors.symbol ? "" : ` (${v.symbol.toUpperCase()})`}`],
    ["Total supply", show("supply")],
    ["For sale", show("sale")],
    ["For liquidity", show("pool")],
    ["Creator share", creator === null ? "Not set" : `${fmt(creator, 0)} (${fmt((creator * 100n * 10n ** 18n) / n("supply")!, 1)}%)`],
    ["Windows", errors.commit || errors.reveal ? "Not set" : `${v.commit} h commit, ${v.reveal} h reveal`],
    ["Raise cap", errors.cap ? "Not set" : `${v.cap} BNB`],
    ["Price at the cap", errors.cap || errors.sale ? "Not set" : `${fmtPrice(n("cap")!, n("sale")!, 10)} BNB`],
    ["Fees", "Not decided yet"],
  ];

  return (
    <div className="wizard">
      <ol className="wiz-steps">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button type="button" aria-current={i === step ? "step" : undefined} disabled={i > step && STEPS.slice(0, i).some((p) => p.keys.some((k) => errors[k]))} onClick={() => setStep(i)}>
              <span className="num">{i + 1}</span> {s.title}
            </button>
          </li>
        ))}
      </ol>

      <form
        className="wiz-main"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (bad) return setTried(true);
          setTried(false);
          if (step < 3) setStep(step + 1);
        }}
      >
        <h2>{STEPS[step].title}</h2>
        <p className="muted">{STEPS[step].hint}</p>
        {STEPS[step].keys.map((k) => (
          <label className="field" key={k}>
            {FIELDS[k][0]}
            <input
              value={v[k]}
              inputMode={FIELDS[k][2] === "num" ? "decimal" : "text"}
              className={FIELDS[k][2] === "num" ? "num" : undefined}
              aria-invalid={!!errors[k] && (tried || FIELDS[k][2] === "num")}
              onChange={(e) => setV({ ...v, [k]: e.target.value })}
            />
            {errors[k] && (tried || FIELDS[k][2] === "num" || v[k]) && <span className="err">{errors[k]}</span>}
          </label>
        ))}
        {step === 3 && (
          <div className="note">
            Launching is not possible yet: the contracts have not been written or deployed. You can save this draft as a file to come back to. <Link href="/security">See build status</Link>
          </div>
        )}
        <div className="btn-row">
          {step > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          {step < 3 ? (
            <button className="btn">Continue</button>
          ) : (
            <button type="button" className="btn" disabled={!complete} onClick={() => download(`${v.symbol.toUpperCase()}-launch-draft.json`, { kind: "ninja-launch-draft", ...v })}>
              Save draft as a file
            </button>
          )}
        </div>
      </form>

      <aside className="wiz-sum">
        <h3>Your launch</h3>
        <dl className="rows num">
          {summary.map(([k, x]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{x}</dd>
            </div>
          ))}
        </dl>
        <p className="small">Everything except the website becomes permanent when commitments open.</p>
      </aside>
    </div>
  );
}
