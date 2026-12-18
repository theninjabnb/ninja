"use client";

import { useState } from "react";
import { DEMO_BIDS } from "@/lib/demo";
import { fmt, fmtPrice, parseUnits, settle, type Bid } from "@/lib/settlement";

const SAMPLE = DEMO_BIDS.filter((b) => b.reveals).map((b) => `${b.wallet}, ${fmt(b.deposit, 2)}, ${fmt(b.intent, 2)}`).join("\n");

function parse(text: string): { bids: Bid[]; error: string } {
  const bids: Bid[] = [];
  const lines = text.split("\n").filter((l) => l.trim());
  for (const [i, line] of lines.entries()) {
    const [wallet, d, a, extra] = line.split(",").map((x) => x.trim());
    const deposit = parseUnits(d ?? "");
    const intent = parseUnits(a ?? "");
    if (!wallet || deposit === null || intent === null || extra !== undefined) return { bids: [], error: `Line ${i + 1} should read: wallet, deposit, amount` };
    if (intent > deposit) return { bids: [], error: `Line ${i + 1}: the amount is larger than the deposit` };
    bids.push({ wallet, deposit, intent });
  }
  return { bids, error: bids.length ? "" : "Add at least one reveal" };
}

export function Verifier({ compact = false }: { compact?: boolean }) {
  const [text, setText] = useState(SAMPLE);
  const [cap, setCap] = useState("3");
  const [tokens, setTokens] = useState("300000000");
  const { bids, error } = parse(text);
  const c = parseUnits(cap);
  const t = parseUnits(tokens);
  const problem = error || (!c ? "Enter a raise cap above 0" : !t ? "Enter tokens for sale above 0" : "");
  const r = problem ? null : settle(bids, c!, t!);

  return (
    <div className={compact ? "verifier verifier-compact" : "verifier"}>
      <div className="stack">
        <label className="field">
          Public reveals: wallet, deposit, amount
          <textarea rows={compact ? 5 : 9} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} className="num" />
        </label>
        <div className="pair">
          <label className="field">
            Raise cap, BNB
            <input inputMode="decimal" value={cap} onChange={(e) => setCap(e.target.value)} className="num" />
          </label>
          <label className="field">
            Tokens for sale
            <input inputMode="decimal" value={tokens} onChange={(e) => setTokens(e.target.value)} className="num" />
          </label>
        </div>
      </div>
      <div aria-live="polite">
        {r ? (
          <>
            <div className="verdict num" key={`${r.priceNum}/${r.priceDen}`}>
              <span>Uniform price</span>
              <strong>{fmtPrice(r.priceNum, r.priceDen, 12)} BNB</strong>
              <span>
                {fmt(r.demand)} BNB revealed, {fmt(r.accepted)} BNB accepted
              </span>
            </div>
            <div className="table-scroll">
              <table className="num">
                <thead>
                  <tr>
                    <th scope="col">Wallet</th>
                    <th scope="col">Accepted</th>
                    <th scope="col">Tokens</th>
                    <th scope="col">Refund</th>
                  </tr>
                </thead>
                <tbody>
                  {r.rows.map((x, i) => (
                    <tr key={i}>
                      <th scope="row">{x.wallet}</th>
                      <td>{fmt(x.accepted, 6)}</td>
                      <td>{fmt(x.tokens, 0)}</td>
                      <td>{fmt(x.refund, 6)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="note" role="alert">{problem}</p>
        )}
      </div>
    </div>
  );
}
