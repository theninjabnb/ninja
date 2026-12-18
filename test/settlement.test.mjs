import assert from "node:assert/strict";
import { test } from "node:test";
import { ONE, curveBuys, fmt, parseUnits, settle } from "../lib/settlement.ts";

const bnb = (s) => parseUnits(s);
const bids = [["A", "0.5", "0.3"], ["B", "1", "0.8"], ["C", "2", "1.6"], ["D", "0.5", "0.45"], ["E", "1", "1"]].map(([wallet, d, i]) => ({ wallet, deposit: bnb(d), intent: bnb(i) }));
const TOKENS = 300_000_000n * ONE;

test("order never changes an allocation", () => {
  const a = settle(bids, bnb("3"), TOKENS);
  const b = settle([...bids].reverse(), bnb("3"), TOKENS);
  for (const r of a.rows) assert.deepEqual(b.rows.find((x) => x.wallet === r.wallet), r);
});

test("never accepts more than the cap or hands out more than the sale", () => {
  const r = settle(bids, bnb("3"), TOKENS);
  assert.ok(r.rows.reduce((s, x) => s + x.accepted, 0n) <= bnb("3"));
  assert.ok(r.rows.reduce((s, x) => s + x.tokens, 0n) <= TOKENS);
  r.rows.forEach((x, i) => assert.equal(x.accepted + x.refund, bids[i].deposit));
});

test("accepts everyone in full below the cap", () => {
  settle(bids, bnb("10"), TOKENS).rows.forEach((x, i) => assert.equal(x.accepted, bids[i].intent));
});

test("an unrevealed bid gets its whole deposit back", () => {
  const r = settle([...bids, { wallet: "F", deposit: bnb("1"), intent: 0n }], bnb("3"), TOKENS).rows.at(-1);
  assert.deepEqual([r.accepted, r.tokens, r.refund], [0n, 0n, bnb("1")]);
});

test("handles no demand", () => {
  assert.equal(settle([{ wallet: "F", deposit: ONE, intent: 0n }], bnb("3"), TOKENS).rows[0].refund, ONE);
});

test("parses amounts exactly and rejects bad input", () => {
  assert.equal(parseUnits("0.000000000000000001"), 1n);
  assert.equal(fmt(parseUnits("1234.5")), "1,234.50");
  for (const s of ["", "-1", "1e3", "abc", "1.2.3"]) assert.equal(parseUnits(s), null);
});

test("the first-come illustration pays earlier buyers more", () => {
  const out = curveBuys([ONE, ONE, ONE], 10n * ONE, 1000n * ONE);
  assert.ok(out[0] > out[1] && out[1] > out[2]);
});
