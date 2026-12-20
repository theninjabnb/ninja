"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { DEMO_BIDS, DEMO_CAP, DEMO_TOKENS, PHASES, TIERS, type Phase } from "@/lib/demo";
import { createKit, download, readKit, type Kit } from "@/lib/kit";
import { fmt, fmtPrice, parseUnits, settle } from "@/lib/settlement";
import { PhaseMark } from "./Marks";
import token from "@/public/images/brand/sphere.webp";

const WINDOW = ["Commitments open", "Reveals open", "Reveals closed", "Pool open"];
const TITLES = ["Hide your amount", "Reveal your amount", "Your allocation", "Claim and withdraw"];

/** Demonstration launch. Every step runs in the browser; no wallet, network or transaction is involved. */
export function Instrument() {
  const [phase, setPhase] = useState<Phase>(0);
  const [tier, setTier] = useState<string>("1");
  const [amount, setAmount] = useState("0.6");
  const [kit, setKit] = useState<Kit | null>(null);
  const [saved, setSaved] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const value = parseUnits(amount);
  const cap = parseUnits(tier)!;
  const error = value === null ? "Enter an amount in BNB, such as 0.6" : value === 0n ? "Enter more than 0" : value > cap ? `This tier covers up to ${tier} BNB` : value * 2n < cap ? "The amount must be at least half of the deposit. Choose a smaller deposit." : "";

  const you = revealed && kit ? { wallet: "You", deposit: parseUnits(kit.tier)!, intent: parseUnits(kit.amount)! } : null;
  const others = DEMO_BIDS.filter((b) => b.reveals);
  const result = settle(you ? [...others, you] : others, DEMO_CAP, DEMO_TOKENS);
  const mine = you ? result.rows[result.rows.length - 1] : null;
  const price = `${fmtPrice(result.priceNum, result.priceDen, 10)} BNB`;

  async function load(f?: File) {
    if (!f) return;
    const r = await readKit(await f.text());
    const tierOk = r && (TIERS as readonly string[]).includes(r.kit.tier);
    const amt = r && parseUnits(r.kit.amount);
    if (!r || !tierOk || !amt || amt > parseUnits(r.kit.tier)!) setMsg("This file is not a Ninja demo recovery kit.");
    else if (!r.valid) setMsg("The amount or salt in this kit does not match its commitment.");
    else {
      setKit(r.kit);
      setSaved(true);
      setRevealed(false);
      setMsg("Kit loaded. It matches its commitment.");
    }
  }

  const row = (k: string, v: string) => (
    <div key={k}>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );

  return (
    <div className="instrument" data-phase={phase}>
      <div className="inst-head">
        <Image src={token} alt="" sizes="72px" />
        <div>
          <h3>Example Token</h3>
          <span className="muted">EXMPL, demonstration launch</span>
        </div>
        <span className="state">
          <PhaseMark phase={phase} size={24} /> {WINDOW[phase]}
        </span>
      </div>

      <div className="life" role="group" aria-label="Preview a phase">
        {PHASES.map((p, i) => (
          <button key={p} type="button" aria-pressed={i === phase} data-past={i < phase} onClick={() => { setPhase(i as Phase); setMsg(""); }}>
            {p}
          </button>
        ))}
      </div>

      <div className="inst-body">
        <dl className="rows num">
          {row("Raise cap", `${fmt(DEMO_CAP)} BNB`)}
          {row("Tokens for sale", fmt(DEMO_TOKENS, 0))}
          {row("Deposit tiers", "0.5, 1 or 2 BNB")}
          {row("Commitments", String(DEMO_BIDS.length + (kit ? 1 : 0)))}
          {row("Revealed demand", phase === 0 ? "Hidden" : `${fmt(result.demand)} BNB`)}
          {row("Settlement price", phase < 2 ? "Not set" : price)}
        </dl>

        <div className="action">
          <h4 key={phase}>{TITLES[phase]}</h4>

          {phase === 0 && !kit && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (error) return;
                setKit(await createKit(tier, amount.trim()));
                setSaved(false);
                setRevealed(false);
              }}
            >
              <fieldset>
                <legend>Deposit, visible to everyone</legend>
                <div className="tiers num">
                  {TIERS.map((t) => (
                    <label key={t}>
                      <input type="radio" name="tier" checked={t === tier} onChange={() => setTier(t)} />
                      <span>{t} BNB</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="field">
                Amount you want to spend, hidden
                <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={!!error} aria-describedby="amt-err" className="num" />
              </label>
              <p id="amt-err" className="err" role="status">{error}</p>
              <button className="btn btn-yellow" disabled={!!error}>Hide this amount</button>
            </form>
          )}

          {phase === 0 && kit && (
            <div className="stack">
              <p>Hidden. Others would see your {kit.tier} BNB deposit and this hash, not your amount.</p>
              <code className="hash">{kit.commitment}</code>
              <p>
                <strong>Save your recovery kit.</strong> It holds the amount and the secret salt. Without it you cannot reveal: you would buy nothing
                and pay the launch&rsquo;s no-reveal fee.
              </p>
              <div className="btn-row">
                <button type="button" className="btn btn-yellow" onClick={() => { download("ninja-demo-kit.json", kit); setSaved(true); }}>
                  {saved ? "Save the kit again" : "Save recovery kit"}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setPhase(1)}>Go to reveal</button>
              </div>
            </div>
          )}

          {phase === 1 && (
            <div className="stack">
              {revealed && kit ? (
                <p>You revealed {kit.amount} BNB. It matched your commitment and counts towards demand.</p>
              ) : kit ? (
                <>
                  <p>Your amount is checked against the commitment you made. Miss this window and you buy nothing, then withdraw your deposit.</p>
                  <button
                    type="button"
                    className="btn btn-yellow"
                    onClick={async () => {
                      const r = await readKit(JSON.stringify(kit));
                      setRevealed(!!r?.valid);
                      if (!r?.valid) setMsg("This amount does not match its commitment.");
                    }}
                  >
                    Reveal {kit.amount} BNB
                  </button>
                </>
              ) : (
                <p>You have no hidden amount in this demo. Load a recovery kit, or go back to commit.</p>
              )}
              {!revealed && (
                <>
                  <button type="button" className="btn btn-ghost" onClick={() => file.current?.click()}>Load a recovery kit</button>
                  <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ""; }} />
                </>
              )}
              {revealed && <button type="button" className="btn" onClick={() => setPhase(2)}>See the settlement</button>}
            </div>
          )}

          {phase >= 2 &&
            (mine ? (
              <>
                <dl className="rows num">
                  {row("You asked to spend", `${kit!.amount} BNB`)}
                  {row("Accepted", `${fmt(mine.accepted, 6)} BNB`)}
                  {row("Tokens", fmt(mine.tokens, 0))}
                  {row("Refund", `${fmt(mine.refund, 6)} BNB`)}
                </dl>
                <p className="small muted">{phase === 2 ? "You paid the same price as every other buyer." : "In a live launch you would claim tokens and withdraw your refund here."}</p>
              </>
            ) : (
              <p>{kit ? "You did not reveal, so you bought nothing. In a real launch your deposit comes back less the no-reveal fee." : "You did not take part in this example. Start at commit to follow your own amount through."}</p>
            ))}
          {msg && <p className="note" role="status">{msg}</p>}
        </div>
      </div>
      <p className="inst-foot">Demonstration only. It runs in your browser with invented participants and sends no transaction.</p>
    </div>
  );
}
