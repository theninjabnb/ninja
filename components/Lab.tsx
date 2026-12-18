"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { DEMO_BIDS, DEMO_CAP, DEMO_TOKENS, PHASES, milli, type Phase } from "@/lib/demo";
import { fmt, fmtPrice, settle } from "@/lib/settlement";
import { PhaseMark } from "./Marks";
import { useAutoplay } from "@/lib/useAutoplay";
import commit from "@/public/images/mechanism/commit.webp";
import reveal from "@/public/images/mechanism/reveal.webp";
import settleArt from "@/public/images/mechanism/settle.webp";
import open from "@/public/images/mechanism/open.webp";

const ART = [
  { src: commit, alt: "Five yellow envelopes of identical size, each closed with a small black star" },
  { src: reveal, alt: "A closed object drawn apart into transparent layers around a yellow core" },
  { src: settleArt, alt: "Five blocks of different areas cut to one height and fitted into a single tray" },
  { src: open, alt: "Two clear reservoirs of spheres and cubes joined by pipes" },
];
const HINTS = ["Sizes are hidden", "Sizes become public", "One price for all", "The pool starts there"];
const NOTES = [
  "Buyers lock a deposit from a standard tier and post a commitment hash. Observers see the wallet, the tier and the hash. They cannot see what each buyer intends to spend.",
  "The window has closed, so nobody can react to what they learn. Each revealed amount is checked against its commitment. Wallet F does not reveal, buys nothing and can withdraw its deposit.",
  "The accepted raise is the smaller of revealed demand and the cap. Above the cap, every buyer is scaled by the same ratio and pays the same price.",
  "Accepted funds seed the pool at the settlement price. Buyers claim tokens and withdraw what was not used. From here it is ordinary open-market trading.",
];

export function Lab() {
  const [phase, setPhase] = useState<Phase>(0);
  const [intents, setIntents] = useState(() => DEMO_BIDS.map((b) => Number(b.intent / milli(1))));
  const [who, setWho] = useState(2);
  const [xray, setXray] = useState(false);
  const [auto, setAuto] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const stop = () => setAuto(false);
  // Plays through the four phases by itself until the visitor touches a control.
  useAutoplay(ref, () => setPhase((p) => ((p + 1) % 4) as Phase), 5200, auto);

  const bids = useMemo(() => DEMO_BIDS.map((b, i) => ({ ...b, intent: milli(intents[i]) })), [intents]);
  const result = useMemo(() => settle(bids.map((b) => (b.reveals ? b : { ...b, intent: 0n })), DEMO_CAP, DEMO_TOKENS), [bids]);
  const deposits = bids.reduce((s, b) => s + b.deposit, 0n);
  const refunds = result.rows.reduce((s, r) => s + r.refund, 0n);
  const ratio = result.demand === 0n ? 0n : (result.accepted * 10000n) / result.demand;
  const price = `${fmtPrice(result.priceNum, result.priceDen, 10)} BNB`;
  const bnb = (v: bigint, d = 3) => `${fmt(v, d)} BNB`;

  const facts: [string, string][] = [
    [["Commitments", "6"], ["Deposits locked", bnb(deposits, 2)], ["Total demand", "Not knowable yet"], ["Price", "Not set"]],
    [["Revealed", "5 of 6"], ["Revealed demand", bnb(result.demand, 2)], ["Raise cap", bnb(DEMO_CAP, 2)], ["Price", "Not set"]],
    [["Revealed demand", bnb(result.demand, 2)], ["Accepted", bnb(result.accepted, 2)], ["Each buyer filled", `${fmt(ratio * 10n ** 16n, 2)}%`], ["Uniform price", price]],
    [["Opening price", price], ["Tokens distributed", fmt(result.rows.reduce((s, r) => s + r.tokens, 0n), 0)], ["Refundable", bnb(refunds, 2)], ["Example pool funding", bnb(result.accepted, 2)]],
  ][phase] as [string, string][];

  const width = (v: bigint, of: bigint) => `${Number((v * 1000n) / of) / 10}%`;
  const go = (p: number) => setPhase(p as Phase);
  const tier = bids[who].deposit / milli(1);

  return (
    <div className="lab" data-phase={phase} ref={ref}>
      <div className="lab-phases" role="group" aria-label="Launch phase" onClickCapture={stop}>
        {PHASES.map((p, i) => (
          <button key={p} type="button" aria-pressed={i === phase} onClick={() => go(i)}>
            <PhaseMark phase={i as Phase} size={36} />
            <span>
              <strong>{p}</strong>
              <small>{HINTS[i]}</small>
            </span>
          </button>
        ))}
      </div>

      <div className="lab-canvas" onClickCapture={stop}>
        <div className="lab-art">
          {ART.map((a, i) =>
            (i - phase + 4) % 4 <= 1 || (phase - i + 4) % 4 <= 1 ? (
              <Image key={a.alt} src={a.src} alt={i === phase ? a.alt : ""} data-shown={i === phase} sizes="(min-width: 1100px) 760px, 100vw" />
            ) : null,
          )}
        </div>
        <ul className="bidders num">
          {bids.map((b, i) => {
            const r = result.rows[i];
            const visible = b.reveals && (phase > 0 || xray);
            const state = !b.reveals && phase > 0 ? "missed" : visible ? "shown" : "sealed";
            return (
              <li key={b.wallet} data-state={state}>
                <span className="who">{b.wallet}</span>
                <span className="tier">{fmt(b.deposit, 1)} BNB tier</span>
                <span className="gauge" aria-hidden="true">
                  <i className="want" style={{ width: visible ? width(b.intent, b.deposit) : "100%" }} />
                  {phase >= 2 && b.reveals && <i className="got" style={{ width: width(r.accepted, b.deposit) }} />}
                </span>
                <span className="amount">
                  {state === "missed"
                    ? phase === 1
                      ? "Not revealed"
                      : `${bnb(r.refund, 2)} back`
                    : state === "sealed"
                      ? "Amount hidden"
                      : phase < 2
                        ? bnb(b.intent, 2)
                        : phase === 2
                          ? `${bnb(r.accepted)} in`
                          : `${fmt(r.tokens / 1_000_000n, 2)}M tokens`}
                </span>
                {phase === 3 && b.reveals && <span className="tier">{bnb(r.refund)} back</span>}
              </li>
            );
          })}
        </ul>
        {phase === 0 && (
          <label className="xray">
            <input type="checkbox" checked={xray} onChange={(e) => setXray(e.target.checked)} />
            <span>Teaching view: show the hidden amounts. No real observer could see these during commit.</span>
          </label>
        )}
      </div>

      <div className="lab-panel" aria-live={auto ? "off" : "polite"}>
        <p key={`note-${phase}`}>{NOTES[phase]}</p>
        <dl className="rows num" key={phase}>
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {(phase > 0 || xray) && (
          <div className="tune" onInputCapture={stop} onChangeCapture={stop}>
            <label htmlFor="lab-who">Change a buyer&rsquo;s amount</label>
            <div>
              <select id="lab-who" value={who} onChange={(e) => setWho(Number(e.target.value))}>
                {bids.map((b, i) => b.reveals && <option key={b.wallet} value={i}>{b.wallet}</option>)}
              </select>
              <output className="num">{bnb(bids[who].intent, 2)}</output>
            </div>
            <input
              type="range"
              aria-label={`${bids[who].wallet} intended spend`}
              min={50}
              max={Number(tier)}
              step={50}
              value={intents[who]}
              onChange={(e) => setIntents(intents.map((v, i) => (i === who ? Number(e.target.value) : v)))}
            />
          </div>
        )}
        <div className="btn-row" onClickCapture={stop}>
          <button type="button" className="btn btn-ghost" disabled={phase === 0} onClick={() => go(phase - 1)}>
            Back
          </button>
          {phase < 3 ? (
            <button type="button" className="btn" onClick={() => go(phase + 1)}>
              Next: {PHASES[phase + 1].toLowerCase()}
            </button>
          ) : (
            <button type="button" className="btn" onClick={() => go(0)}>
              Replay
            </button>
          )}
          <button
            type="button"
            className="text-btn"
            onClick={() => {
              setIntents(DEMO_BIDS.map((b) => Number(b.intent / milli(1))));
              setXray(false);
              setWho(2);
              go(0);
            }}
          >
            Reset
          </button>
        </div>
        <button type="button" className="text-btn lab-auto" aria-pressed={auto} onClick={() => setAuto(!auto)}>
          {auto ? "Playing by itself. Pause" : "Play it by itself"}
        </button>
      </div>
    </div>
  );
}
