// Reference settlement maths for the illustrative demo.
// Integer arithmetic only (BigInt). Amounts are in wei-style 18-decimal units.
// This mirrors the approved pricing model: demand-derived uniform price,
// capped raise, pro rata above the cap. It is NOT the audited contract logic.

export const ONE = 10n ** 18n;

export type Bid = { wallet: string; deposit: bigint; intent: bigint };

export type Settlement = {
  demand: bigint; // total revealed demand
  accepted: bigint; // min(demand, cap)
  priceNum: bigint; // price = priceNum / priceDen (quote per token)
  priceDen: bigint;
  rows: { wallet: string; accepted: bigint; tokens: bigint; refund: bigint }[];
};

export function settle(bids: Bid[], cap: bigint, saleTokens: bigint): Settlement {
  const demand = bids.reduce((s, b) => s + b.intent, 0n);
  const accepted = demand < cap ? demand : cap;
  const rows = bids.map((b) => {
    // Round accepted spend down; the remainder stays refundable to the buyer.
    const a = demand === 0n ? 0n : (b.intent * accepted) / demand;
    const tokens = accepted === 0n ? 0n : (a * saleTokens) / accepted;
    return { wallet: b.wallet, accepted: a, tokens, refund: b.deposit - a };
  });
  return { demand, accepted, priceNum: accepted, priceDen: saleTokens, rows };
}

/** Format an 18-decimal bigint with a fixed number of decimals, no floats. */
export function fmt(v: bigint, decimals = 2): string {
  const scale = 10n ** BigInt(18 - decimals);
  const q = v / scale;
  const whole = q / 10n ** BigInt(decimals);
  const frac = (q % 10n ** BigInt(decimals)).toString().padStart(decimals, "0");
  const w = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimals === 0 ? w : `${w}.${frac}`;
}

/** Price as a decimal string with `decimals` places, from a rational. */
export function fmtPrice(num: bigint, den: bigint, decimals = 10): string {
  if (den === 0n) return "0";
  const scaled = (num * 10n ** BigInt(decimals)) / den;
  const s = scaled.toString().padStart(decimals + 1, "0");
  return `${s.slice(0, -decimals)}.${s.slice(-decimals)}`;
}

/** Parse a plain decimal string into 18-decimal units. Returns null when it is not a valid amount. */
export function parseUnits(s: string): bigint | null {
  const m = /^(\d{1,12})(?:\.(\d{0,18}))?$/.exec(s.trim());
  if (!m) return null;
  return BigInt(m[1]) * ONE + BigInt((m[2] ?? "").padEnd(18, "0"));
}

/** Tokens paid out buy by buy on a simple constant-product curve. Used only to illustrate a first-come launch. */
export function curveBuys(spends: bigint[], virtualQuote: bigint, virtualTokens: bigint): bigint[] {
  let q = virtualQuote;
  let t = virtualTokens;
  return spends.map((s) => {
    const out = (t * s) / (q + s);
    q += s;
    t -= out;
    return out;
  });
}
