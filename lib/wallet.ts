"use client";

// Minimal wallet connection over the browser wallet (EIP-1193). No third-party wallet service is used.
import { useCallback, useEffect, useState } from "react";
import { createWalletClient, custom, http, numberToHex, type Address, type WalletClient } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { CHAIN, RPC } from "./chain";

type Provider = { request: (a: { method: string; params?: unknown[] }) => Promise<unknown>; on?: (e: string, f: (v: unknown) => void) => void; removeListener?: (e: string, f: (v: unknown) => void) => void };
const provider = () => (typeof window === "undefined" ? undefined : (window as unknown as { ethereum?: Provider }).ethereum);

// Local testing only: on a local Hardhat chain, a published test key can stand in for a browser wallet.
// It is ignored on every real network.
const TEST_KEY = CHAIN?.id === 31337 ? (process.env.NEXT_PUBLIC_LOCAL_TEST_KEY as `0x${string}` | undefined) : undefined;

let account: Address | null = null;
let wrongChain = false;
const listeners = new Set<() => void>();
const set = (a: Address | null, w = wrongChain) => {
  account = a;
  wrongChain = w;
  listeners.forEach((f) => f());
};

export function useWallet() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    listeners.add(f);
    const p = provider();
    const onAccounts = (v: unknown) => set(((v as Address[])[0] ?? null) as Address | null);
    const onChain = (v: unknown) => set(account, Number(v) !== CHAIN?.id);
    if (!TEST_KEY && p) {
      // Pick up a wallet that is already connected, without opening a prompt.
      p.request({ method: "eth_accounts" }).then(onAccounts).catch(() => {});
      p.request({ method: "eth_chainId" }).then(onChain).catch(() => {});
      p.on?.("accountsChanged", onAccounts);
      p.on?.("chainChanged", onChain);
    }
    return () => {
      listeners.delete(f);
      p?.removeListener?.("accountsChanged", onAccounts);
      p?.removeListener?.("chainChanged", onChain);
    };
  }, []);

  const connect = useCallback(async () => {
    if (TEST_KEY) return set(privateKeyToAccount(TEST_KEY).address, false);
    const p = provider();
    if (!p) throw new Error("No wallet found. Install a browser wallet such as MetaMask.");
    const accounts = (await p.request({ method: "eth_requestAccounts" })) as Address[];
    set(accounts[0] ?? null, Number(await p.request({ method: "eth_chainId" })) !== CHAIN?.id);
  }, []);

  const switchChain = useCallback(async () => {
    const p = provider();
    if (!p || !CHAIN) return;
    const chainId = numberToHex(CHAIN.id);
    try {
      await p.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
    } catch {
      await p.request({ method: "wallet_addEthereumChain", params: [{ chainId, chainName: CHAIN.name, nativeCurrency: CHAIN.nativeCurrency, rpcUrls: CHAIN.rpcUrls.default.http, blockExplorerUrls: CHAIN.blockExplorers ? [CHAIN.blockExplorers.default.url] : [] }] });
    }
  }, []);

  return { account, wrongChain, hasWallet: !!TEST_KEY || !!provider(), connect, switchChain };
}

/** A client that can sign for the connected wallet. */
export function signer(): WalletClient | null {
  if (!CHAIN || !account) return null;
  if (TEST_KEY) return createWalletClient({ chain: CHAIN, transport: http(RPC), account: privateKeyToAccount(TEST_KEY) });
  const p = provider();
  return p ? createWalletClient({ chain: CHAIN, transport: custom(p), account }) : null;
}

/** Asks the browser wallet to list a token. Resolves to false when the wallet declines. */
export async function watchToken(address: Address, symbol: string, image: string): Promise<boolean> {
  const p = provider();
  if (!p) throw new Error("No wallet found. Install a browser wallet such as MetaMask.");
  return !!(await p.request({ method: "wallet_watchAsset", params: { type: "ERC20", options: { address, symbol: symbol.slice(0, 11), decimals: 18, image } } as unknown as unknown[] }));
}

/** Turn a wallet or contract error into one plain sentence. */
export function explain(e: unknown): string {
  const m = (e as { shortMessage?: string; message?: string })?.shortMessage ?? (e as Error)?.message ?? "Something went wrong.";
  if (/rejected|denied/i.test(m)) return "You cancelled the request in your wallet.";
  const name = /error (\w+)\(/i.exec(m)?.[1] ?? /reverted with.*?:\s*(\w+)/i.exec(m)?.[1];
  const known: Record<string, string> = {
    NotInCommitWindow: "The commit window is not open.",
    NotInRevealWindow: "The reveal window is not open.",
    NotATier: "That deposit is not one of this launch's sizes.",
    AlreadyCommitted: "This wallet has already committed to this launch.",
    DepositLimitReached: "This launch has reached its deposit limit.",
    AlreadyRevealed: "This wallet has already revealed.",
    WrongReveal: "The amount or secret does not match your commitment.",
    RevealNotOver: "The reveal window is still open.",
    AlreadyClaimed: "This wallet has already claimed.",
    NothingCommitted: "This wallet has no commitment in this launch.",
    OverGuardedLimit: "The deposit limit is above the guarded limit.",
    BadConfig: "The contract rejected these rules.",
  };
  return (name && known[name]) || m.split("\n")[0];
}
