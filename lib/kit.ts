// Recovery kits. Everything here runs in the browser and sends nothing.
// The demonstration launch uses a stand-in hash. Real launches use the contract's own commitment format (see chainKit below).

export type Kit = { kind: "ninja-demo-kit"; version: 1; tier: string; amount: string; salt: string; commitment: string };

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");

async function digest(tier: string, amount: string, salt: string) {
  const data = new TextEncoder().encode(`ninja-demo|${tier}|${amount}|${salt}`);
  return `0x${hex(new Uint8Array(await crypto.subtle.digest("SHA-256", data)))}`;
}

export async function createKit(tier: string, amount: string): Promise<Kit> {
  const salt = `0x${hex(crypto.getRandomValues(new Uint8Array(32)))}`;
  return { kind: "ninja-demo-kit", version: 1, tier, amount, salt, commitment: await digest(tier, amount, salt) };
}

/** Parse a kit file and check that its contents still hash to its commitment. */
export async function readKit(text: string): Promise<{ kit: Kit; valid: boolean } | null> {
  try {
    const k = JSON.parse(text) as Kit;
    if (k?.kind !== "ninja-demo-kit" || [k.tier, k.amount, k.salt, k.commitment].some((v) => typeof v !== "string")) return null;
    return { kit: k, valid: (await digest(k.tier, k.amount, k.salt)) === k.commitment };
  } catch {
    return null;
  }
}

export function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ───────── kits for real launches ─────────
import { encodeAbiParameters, keccak256, type Address, type Hex } from "viem";

export type ChainKit = { kind: "ninja-kit"; version: 1; chainId: number; launch: Address; buyer: Address; deposit: string; amount: string; salt: Hex; commitment: Hex };

/** The contract's commitment: keccak256(abi.encode(chainId, launch, buyer, amount, salt)). Amounts are in wei. */
export const commitmentOf = (chainId: number, launch: Address, buyer: Address, amount: bigint, salt: Hex): Hex =>
  keccak256(encodeAbiParameters([{ type: "uint256" }, { type: "address" }, { type: "address" }, { type: "uint256" }, { type: "bytes32" }], [BigInt(chainId), launch, buyer, amount, salt]));

export function createChainKit(chainId: number, launch: Address, buyer: Address, deposit: bigint, amount: bigint): ChainKit {
  const salt = `0x${hex(crypto.getRandomValues(new Uint8Array(32)))}` as Hex;
  return { kind: "ninja-kit", version: 1, chainId, launch, buyer, deposit: deposit.toString(), amount: amount.toString(), salt, commitment: commitmentOf(chainId, launch, buyer, amount, salt) };
}

export function readChainKit(text: string): { kit: ChainKit; valid: boolean } | null {
  try {
    const k = JSON.parse(text) as ChainKit;
    if (k?.kind !== "ninja-kit" || !/^\d+$/.test(k.amount) || !/^\d+$/.test(k.deposit) || !/^0x[0-9a-f]{64}$/i.test(k.salt)) return null;
    return { kit: k, valid: commitmentOf(k.chainId, k.launch, k.buyer, BigInt(k.amount), k.salt) === k.commitment };
  } catch {
    return null;
  }
}

// A copy is also kept in this browser so a reveal works without finding the file. The file is still the backup.
const slot = (launch: string, buyer: string) => `ninja-kit:${launch.toLowerCase()}:${buyer.toLowerCase()}`;
export const storeKit = (k: ChainKit) => localStorage.setItem(slot(k.launch, k.buyer), JSON.stringify(k));
export const storedKit = (launch: string, buyer: string) => readChainKit(localStorage.getItem(slot(launch, buyer)) ?? "")?.kit ?? null;
