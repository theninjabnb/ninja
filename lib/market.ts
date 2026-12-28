"use client";

// Reads a token's pool straight from PancakeSwap once it is open: price, liquidity and market value.
import { erc20Abi, parseAbi, type Address } from "viem";
import { launchAbi } from "./abi";
import { CHAIN, publicClient } from "./chain";

const pairAbi = parseAbi(["function getReserves() view returns (uint112, uint112, uint32)"]);
const v2Abi = parseAbi(["function getPair(address, address) view returns (address)"]);
// Tether on BNB Smart Chain, used only to show prices in dollars. It has 18 decimals there.
const USDT: Address = "0x55d398326f99059fF775485246999027B3197955";
const ONE = 10n ** 18n;

export type Market = {
  /** BNB and tokens sitting in the pool. */
  poolBnb: bigint;
  poolTokens: bigint;
  supply: bigint;
  /** Every token valued at the pool price, in BNB. */
  marketCapBnb: bigint;
  /** Dollars per BNB, 18 decimals. Null when it could not be read. */
  bnbUsd: bigint | null;
};

const reserves = async (pair: Address, a: Address, b: Address) => {
  const [r0, r1] = await publicClient!.readContract({ address: pair, abi: pairAbi, functionName: "getReserves" });
  // A pair always stores the lower address first.
  return a.toLowerCase() < b.toLowerCase() ? ([r0, r1] as const) : ([r1, r0] as const);
};

export async function readMarket(launch: Address, token: Address, pair: Address): Promise<Market> {
  const c = publicClient!;
  const [wbnb, v2, supply] = await Promise.all([
    c.readContract({ address: launch, abi: launchAbi, functionName: "wbnb" }),
    c.readContract({ address: launch, abi: launchAbi, functionName: "v2Factory" }),
    c.readContract({ address: token, abi: erc20Abi, functionName: "totalSupply" }),
  ]);
  const [poolTokens, poolBnb] = await reserves(pair, token, wbnb);
  let bnbUsd: bigint | null = null;
  if (CHAIN?.id === 56) {
    try {
      const usdPair = await c.readContract({ address: v2, abi: v2Abi, functionName: "getPair", args: [wbnb, USDT] });
      const [b, u] = await reserves(usdPair, wbnb, USDT);
      if (b > 0n) bnbUsd = (u * ONE) / b;
    } catch {}
  }
  return { poolBnb, poolTokens, supply, marketCapBnb: poolTokens > 0n ? (poolBnb * supply) / poolTokens : 0n, bnbUsd };
}

/** Dollars, shortened: $1.2K, $3.4M. */
export function usd(bnbAmount: bigint, bnbUsd: bigint): string {
  const v = Number((bnbAmount * bnbUsd) / ONE / 10n ** 12n) / 1e6;
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${v.toFixed(2)}`;
}

/** A token price in dollars. Small prices keep four meaningful digits. */
export function usdPrice(poolBnb: bigint, poolTokens: bigint, bnbUsd: bigint): string {
  if (poolTokens === 0n) return "";
  const v = Number((poolBnb * bnbUsd) / poolTokens) / 1e18;
  return `$${v >= 1 ? v.toFixed(2) : Number(v.toPrecision(4)).toString()}`;
}
