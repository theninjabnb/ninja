import { ONE, type Bid } from "./settlement";

export const milli = (n: number) => (BigInt(n) * ONE) / 1000n;

// Invented participants for the on-site demonstrations. None of these wallets or amounts are real.
export type DemoBid = Bid & { reveals: boolean };
export const DEMO_BIDS: DemoBid[] = [
  { wallet: "Wallet A", deposit: milli(500), intent: milli(300), reveals: true },
  { wallet: "Wallet B", deposit: milli(1000), intent: milli(800), reveals: true },
  { wallet: "Wallet C", deposit: milli(2000), intent: milli(1600), reveals: true },
  { wallet: "Wallet D", deposit: milli(500), intent: milli(450), reveals: true },
  { wallet: "Wallet E", deposit: milli(1000), intent: milli(1000), reveals: true },
  { wallet: "Wallet F", deposit: milli(1000), intent: milli(700), reveals: false },
];
export const DEMO_CAP = milli(3000);
export const DEMO_TOKENS = 300_000_000n * ONE;
export const TIERS = ["0.5", "1", "2"] as const;

export const PHASES = ["Commit", "Reveal", "Settle", "Open"] as const;
export type Phase = 0 | 1 | 2 | 3;
