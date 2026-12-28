"use client";

// Reads one launch, or the list of launches, straight from the contracts.
import { useCallback, useEffect, useState } from "react";
import { erc20Abi, formatEther, type Address } from "viem";
import { factoryAbi, launchAbi } from "./abi";
import { FACTORIES, launchKind, publicClient, type TokenKind } from "./chain";
import { readMarket } from "./market";

export type LaunchInfo = {
  address: Address;
  token: Address;
  creator: Address;
  name: string;
  symbol: string;
  saleTokens: bigint;
  creatorTokens: bigint;
  raiseCap: bigint;
  minRaise: bigint;
  maxTotalDeposits: bigint;
  noRevealFeeBps: bigint;
  openedAt: number;
  /** False when this address was not made by a Ninja factory. */
  genuine: boolean;
  /** "cas20" when the token is a CAS20 token with no admin, otherwise the standard token. */
  kind: TokenKind;
  commitStart: number;
  commitEnd: number;
  revealEnd: number;
  tiers: readonly bigint[];
  totalDeposits: bigint;
  commitCount: bigint;
  revealCount: bigint;
  demand: bigint;
  accepted: bigint;
  pair: Address;
  /** 0 not started, 1 commit, 2 reveal, 3 waiting to be settled, 4 open, 5 failed */
  phase: number;
  now: number;
};
export type MyBid = { deposit: bigint; amount: bigint; claimed: boolean; spend: bigint; tokens: bigint; refund: bigint };

export const PHASE_LABEL = ["Opens soon", "Commitments open", "Reveals open", "Waiting to be settled", "Pool open", "Did not go ahead"];

/** BNB with up to `d` decimals and no trailing zeros. */
export function bnb(v: bigint, d = 6): string {
  const [w, f = ""] = formatEther(v).split(".");
  const frac = f.slice(0, d).replace(/0+$/, "");
  return frac ? `${w}.${frac}` : w;
}

export async function readLaunch(address: Address): Promise<LaunchInfo> {
  const c = publicClient!;
  const r = <T,>(functionName: string) => c.readContract({ address, abi: launchAbi, functionName } as never) as Promise<T>;
  const [token, creator, saleTokens, creatorTokens, raiseCap, minRaise, maxTotalDeposits, commitStart, commitEnd, revealEnd, tiers, totalDeposits, commitCount, revealCount, demand, accepted, pair, phase, block, noRevealFeeBps, openedAt, genuine] =
    await Promise.all([
      r<Address>("token"), r<Address>("creator"), r<bigint>("saleTokens"), r<bigint>("creatorTokens"), r<bigint>("raiseCap"), r<bigint>("minRaise"), r<bigint>("maxTotalDeposits"),
      r<bigint>("commitStart"), r<bigint>("commitEnd"), r<bigint>("revealEnd"), r<readonly bigint[]>("tiers"), r<bigint>("totalDeposits"), r<bigint>("commitCount"), r<bigint>("revealCount"),
      r<bigint>("demand"), r<bigint>("accepted"), r<Address>("pair"), r<number>("phase"), c.getBlock(), r<bigint>("noRevealFeeBps"), r<bigint>("openedAt"),
      launchKind(address),
    ]);
  const [name, symbol] = await Promise.all([c.readContract({ address: token, abi: erc20Abi, functionName: "name" }), c.readContract({ address: token, abi: erc20Abi, functionName: "symbol" })]);
  return { address, token, creator, name, symbol, saleTokens, creatorTokens, raiseCap, minRaise, maxTotalDeposits, commitStart: Number(commitStart), commitEnd: Number(commitEnd), revealEnd: Number(revealEnd), tiers, totalDeposits, commitCount, revealCount, demand, accepted, pair, phase: Number(phase), now: Number(block.timestamp), noRevealFeeBps, openedAt: Number(openedAt), genuine: genuine !== null, kind: genuine ?? "standard" };
}

export async function readBid(launch: Address, buyer: Address): Promise<MyBid | null> {
  const c = publicClient!;
  const [bid, quote] = await Promise.all([
    c.readContract({ address: launch, abi: launchAbi, functionName: "bids", args: [buyer] }),
    c.readContract({ address: launch, abi: launchAbi, functionName: "quote", args: [buyer] }),
  ]);
  if (bid[1] === 0n) return null;
  return { deposit: bid[1], amount: bid[2], claimed: bid[3], spend: quote[0], tokens: quote[1], refund: quote[2] };
}

type State<T> = { data: T | null; error: string; loading: boolean; refresh: () => void };

/** Keeps a value fresh by reading it again every few seconds. */
function usePolled<T>(read: (() => Promise<T>) | null, key: string): State<T> {
  const [s, setS] = useState<{ key: string; data: T | null; error: string }>({ key: "", data: null, error: "" });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!read) return;
    let live = true;
    const run = () => read().then((data) => live && setS({ key, data, error: "" }), () => live && setS((p) => ({ key, data: p.key === key ? p.data : null, error: "Could not read from the chain. Check your connection and try again." })));
    run();
    const t = setInterval(run, 8000);
    return () => {
      live = false;
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, n]);
  const fresh = s.key === key;
  return { data: fresh ? s.data : null, error: fresh ? s.error : "", loading: !!read && !fresh, refresh: useCallback(() => setN((x) => x + 1), []) };
}

export const useLaunch = (address: Address | null) => usePolled(address && publicClient ? () => readLaunch(address) : null, address ?? "");
export const useMarket = (launch: Address, token: Address | null, pair: Address | null) => usePolled(token && pair && publicClient ? () => readMarket(launch, token, pair) : null, `market:${pair}`);
export const useBid = (launch: Address | null, buyer: Address | null) => usePolled(launch && buyer && publicClient ? () => readBid(launch, buyer) : null, `${launch}:${buyer}`);

/** Every launch the factory has made, newest first. With a wallet, also that wallet's bid in each. */
export function useLaunches(buyer: Address | null = null) {
  return usePolled(
    FACTORIES.length && publicClient
      ? async () => {
          const pages = await Promise.all(FACTORIES.map((f) => publicClient!.readContract({ address: f.address, abi: factoryAbi, functionName: "launchesPage", args: [0n, 200n] })));
          const list = await Promise.all(pages.flat().map(async (a) => ({ info: await readLaunch(a), bid: buyer ? await readBid(a, buyer) : null })));
          // Launches from both factories, newest first.
          return list.sort((x, y) => y.info.commitStart - x.info.commitStart);
        }
      : null,
    `list:${buyer}`,
  );
}
