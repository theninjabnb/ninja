"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { useAutoplay } from "@/lib/useAutoplay";
import { ONE, curveBuys, fmt, settle } from "@/lib/settlement";

const PEOPLE = ["Ana", "Ben", "Chi", "Dev", "Eli"];
const SPEND = PEOPLE.map(() => ONE);
const MILLION = 1_000_000n;

/** Five equal buyers. Reordering them changes the curve result and leaves the Ninja result alone. */
export function Race() {
  const [order, setOrder] = useState([0, 1, 2, 3, 4]);
  const [auto, setAuto] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  // The queue reshuffles by itself until the visitor reorders it.
  useAutoplay(ref, () => setOrder((o) => [o[4], ...o.slice(0, 4)]), 2600, auto);
  const { curve, uniform, max } = useMemo(() => {
    const curve = curveBuys(SPEND, 10n * ONE, 1000n * MILLION * ONE);
    const total = curve.reduce((a, b) => a + b, 0n);
    const s = settle(PEOPLE.map((wallet) => ({ wallet, deposit: ONE, intent: ONE })), 5n * ONE, total);
    return { curve, uniform: s.rows[0].tokens, max: curve[0] };
  }, []);

  const move = (pos: number, by: number) =>
    setOrder((o) => {
      const n = [...o];
      [n[pos], n[pos + by]] = [n[pos + by], n[pos]];
      return n;
    });
  const bar = (v: bigint) => ({ "--h": Number((v * 1000n) / max) / 1000 }) as CSSProperties;
  const m = (v: bigint) => `${fmt(v / MILLION, 1)}M`;

  return (
    <div className="race" ref={ref}>
      <div className="race-order" onClickCapture={() => setAuto(false)}>
        <h3>Who gets there first?</h3>
        <p className="muted">Each buyer spends 1 BNB. Change the order and watch both sides.</p>
        <ol>
          {order.map((p, i) => (
            <li key={p}>
              <span className="num">{i + 1}</span>
              <strong>{PEOPLE[p]}</strong>
              <button type="button" aria-label={`Move ${PEOPLE[p]} earlier`} disabled={i === 0} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button type="button" aria-label={`Move ${PEOPLE[p]} later`} disabled={i === 4} onClick={() => move(i, 1)}>
                ↓
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOrder((o) => [...o].reverse())}>
          Reverse the order
        </button>
      </div>
      {([["First come, first served", false], ["Ninja", true]] as const).map(([title, sealed]) => (
        <div className={sealed ? "race-side race-sealed" : "race-side"} key={title}>
          <h3>{title}</h3>
          <p>{sealed ? "Everyone in the window settles together." : "Every buy moves the price for the next one."}</p>
          <div className="race-bars num">
            {PEOPLE.map((name, p) => {
              const tokens = sealed ? uniform : curve[order.indexOf(p)];
              return (
                <div key={name}>
                  <span>{m(tokens)}</span>
                  <i style={bar(tokens)} />
                  <b>{name}</b>
                </div>
              );
            })}
          </div>
          <p className="small">{sealed ? "Tokens for 1 BNB. The order changes nothing." : "Tokens for 1 BNB, by place in the queue."}</p>
        </div>
      ))}
    </div>
  );
}
