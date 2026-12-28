"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { isAddress, type Address } from "viem";
import { launchAbi } from "@/lib/abi";
import { CHAIN, CHAIN_LABEL, IS_TEST, LIVE, explorer, publicClient, short } from "@/lib/chain";
import { createChainKit, download, readChainKit, storeKit, storedKit, type ChainKit } from "@/lib/kit";
import { PHASE_LABEL, bnb, useBid, useLaunch, useLaunches, type LaunchInfo } from "@/lib/launch";
import { fmt, fmtPrice, parseUnits } from "@/lib/settlement";
import { explain, signer, useWallet } from "@/lib/wallet";
import { hasDetails, type Details } from "@/lib/profile";
import { PhaseMark } from "./Marks";
import { Market, ProfileEditor, Share, TokenDetails, TokenImage, useDetails } from "./Token";

const when = (t: number) => new Date(t * 1000).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const row = (k: string, v: React.ReactNode) => (
  <div key={k}>
    <dt>{k}</dt>
    <dd>{v}</dd>
  </div>
);

/** Header button: connect, switch network, or show the connected wallet. Hidden until contracts are configured. */
export function WalletButton() {
  const w = useWallet();
  const [err, setErr] = useState("");
  if (!LIVE) return null;
  if (w.account && w.wrongChain)
    return (
      <button type="button" className="btn btn-ghost wallet" onClick={() => w.switchChain().catch((e) => setErr(explain(e)))}>
        Switch network
      </button>
    );
  if (w.account) return <span className="wallet num" title={w.account}>{short(w.account)}</span>;
  return (
    <button type="button" className="btn btn-ghost wallet" title={err} onClick={() => w.connect().catch((e) => setErr(explain(e)))}>
      Connect wallet
    </button>
  );
}

/** Wraps a wallet action: asks to connect first, then to switch network, then shows the action. */
function Gate({ children }: { children: React.ReactNode }) {
  const w = useWallet();
  const [err, setErr] = useState("");
  if (!w.account)
    return (
      <div className="stack">
        <p>Connect a wallet to take part.</p>
        <button type="button" className="btn btn-yellow" onClick={() => w.connect().catch((e) => setErr(explain(e)))}>Connect wallet</button>
        {err && <p className="note" role="status">{err}</p>}
      </div>
    );
  if (w.wrongChain)
    return (
      <div className="stack">
        <p>Your wallet is on a different network.</p>
        <button type="button" className="btn btn-yellow" onClick={() => w.switchChain().catch((e) => setErr(explain(e)))}>Switch network</button>
        {err && <p className="note" role="status">{err}</p>}
      </div>
    );
  return <>{children}</>;
}

export function TestBanner() {
  if (!LIVE || !IS_TEST) return null;
  return (
    <p className="note live-note">
      <strong>{CHAIN_LABEL}.</strong> This uses test funds with no value.
    </p>
  );
}

function Card({ l, mine }: { l: LaunchInfo; mine?: string }) {
  return (
    <li>
      <Link href={`/launch?a=${l.address}`} className="launch-card">
        <span className="state"><PhaseMark phase={Math.min(Math.max(l.phase - 1, 0), 3) as 0 | 1 | 2 | 3} size={22} /> {PHASE_LABEL[l.phase]}</span>
        <span className="card-id">
          <TokenImage launch={l.address} symbol={l.symbol} size={48} />
          <span>
            <h3>{l.name}</h3>
            <span className="muted num">{l.symbol}</span>
            {l.kind === "cas20" && <span className="kind">CAS20</span>}
          </span>
        </span>
        <dl className="rows num">
          {row("Raise cap", <>{bnb(l.raiseCap)} BNB</>)}
          {row("Commitments", String(l.commitCount))}
          {row(l.phase <= 1 ? "Commit closes" : "Reveal closes", when(l.phase <= 1 ? l.commitEnd : l.revealEnd))}
          {mine && row("Your deposit", <>{mine} BNB</>)}
        </dl>
      </Link>
    </li>
  );
}

const TABS: [string, number[]][] = [
  ["All", [0, 1, 2, 3, 4, 5]],
  ["Upcoming", [0]],
  ["Taking bids", [1, 2, 3]],
  ["Trading", [4]],
  ["Ended", [5]],
];

/** Launch list. With `mine`, only launches the connected wallet has committed to. */
export function LiveLaunches({ mine = false }: { mine?: boolean }) {
  const w = useWallet();
  const { data, error, loading } = useLaunches(mine ? w.account : null);
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("");
  if (mine && !w.account) return <Gate>{null}</Gate>;
  const all = (data ?? []).filter((x) => !mine || x.bid);
  if (loading && !data) return <p className="muted" role="status">Reading launches from the chain</p>;
  if (error && !data) return <p className="note" role="status">{error}</p>;
  if (!all.length) return <p className="muted">{mine ? "This wallet has no commitments." : "No launches have been created yet."}</p>;
  const grid = (items: typeof all) => <ul className="launch-grid">{items.map((x) => <Card key={x.info.address} l={x.info} mine={x.bid ? bnb(x.bid.deposit) : undefined} />)}</ul>;
  if (mine) return grid(all);
  const needle = q.trim().toLowerCase();
  const found = all.filter((x) => !needle || x.info.name.toLowerCase().includes(needle) || x.info.symbol.toLowerCase().includes(needle) || x.info.address.toLowerCase() === needle || x.info.token.toLowerCase() === needle);
  const list = found.filter((x) => TABS[tab][1].includes(x.info.phase));
  return (
    <div className="stack">
      <div className="explore-bar">
        <div className="tabs" role="group" aria-label="Filter launches">
          {TABS.map(([label, phases], i) => (
            <button key={label} type="button" aria-pressed={i === tab} onClick={() => setTab(i)}>
              {label} <span className="num">{found.filter((x) => phases.includes(x.info.phase)).length}</span>
            </button>
          ))}
        </div>
        <input type="search" value={q} placeholder="Search by name, symbol or address" aria-label="Search launches" onChange={(e) => setQ(e.target.value)} />
      </div>
      {list.length ? grid(list) : <p className="muted">No launches match.</p>}
    </div>
  );
}

export function LiveLaunch() {
  const a = useSearchParams().get("a") ?? "";
  const address = LIVE && isAddress(a) ? (a as Address) : null;
  const w = useWallet();
  const launch = useLaunch(address);
  const bid = useBid(address, w.account);
  const [tier, setTier] = useState(0);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [loaded, setLoaded] = useState<ChainKit | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const [hasImage, setHasImage] = useState<boolean | null>(null);
  const [imageV, setImageV] = useState(0);
  // What the creator just saved is shown straight away: the stored copy can take a minute to catch up.
  const [saved, setSaved] = useState<Details | null>(null);
  const fetched = useDetails(address);
  const details = saved ? (hasDetails(saved) ? saved : null) : fetched;

  if (!LIVE) return <p className="note">Launches are not available in this build: no contracts are configured.</p>;
  if (!address) return <p className="note">This link does not contain a launch address.</p>;
  const l = launch.data;
  if (!l) return <p className={launch.error ? "note" : "muted"} role="status">{launch.error || "Reading the launch from the chain"}</p>;

  const me = bid.data;
  const kit = w.account ? (loaded && loaded.buyer.toLowerCase() === w.account.toLowerCase() && loaded.launch.toLowerCase() === address.toLowerCase() ? loaded : storedKit(address, w.account)) : null;
  const deposit = l.tiers[Math.min(tier, l.tiers.length - 1)];
  const value = parseUnits(amount);
  const amountError = value === null ? "Enter an amount in BNB, such as 0.6" : value === 0n ? "Enter more than 0" : value > deposit ? "This is more than the deposit you chose" : value * 2n < deposit ? "The amount must be at least half of the deposit. Choose a smaller deposit." : "";
  if (!l.genuine) return <p className="note">This contract was not created by the Ninja factory. Do not send funds to it.</p>;
  const settled = l.phase === 4;
  const feePct = `${Number(l.noRevealFeeBps) / 100}%`;
  const acceptedNow = l.demand < l.raiseCap ? l.demand : l.raiseCap;
  const price = l.demand >= l.minRaise && acceptedNow > 0n ? fmtPrice(settled ? l.accepted : acceptedNow, l.saleTokens, 12) : "";

  async function send(label: string, fn: (s: NonNullable<ReturnType<typeof signer>>) => Promise<`0x${string}`>, done: string) {
    const s = signer();
    if (!s) return setMsg("Connect a wallet first.");
    setBusy(label);
    setMsg("");
    try {
      const hash = await fn(s);
      const r = await publicClient!.waitForTransactionReceipt({ hash });
      setMsg(r.status === "success" ? done : "The transaction failed on chain.");
    } catch (e) {
      setMsg(explain(e));
    }
    setBusy("");
    launch.refresh();
    bid.refresh();
  }
  const call = (functionName: "commit" | "reveal" | "finalize" | "claim", args: readonly unknown[] = [], value?: bigint) => (s: NonNullable<ReturnType<typeof signer>>) =>
    s.writeContract({ address: address!, abi: launchAbi, functionName, args, value, chain: CHAIN, account: s.account! } as never);

  function commit() {
    if (amountError || !w.account || value === null) return;
    // The kit is saved before anything is sent: without it the amount could never be revealed.
    const k = createChainKit(CHAIN!.id, address!, w.account, deposit, value);
    storeKit(k);
    download(`ninja-kit-${l!.symbol}-${short(w.account)}.json`, k);
    void send("commit", call("commit", [k.commitment], deposit), "Committed. Keep your recovery kit safe: you need it to reveal.");
  }

  async function loadKit(f?: File) {
    if (!f) return;
    const r = readChainKit(await f.text());
    if (!r) setMsg("This file is not a Ninja recovery kit.");
    else if (!r.valid) setMsg("This kit has been changed or damaged.");
    else if (r.kit.launch.toLowerCase() !== address!.toLowerCase() || r.kit.buyer.toLowerCase() !== w.account?.toLowerCase()) setMsg("This kit belongs to a different launch or wallet.");
    else {
      setLoaded(r.kit);
      storeKit(r.kit);
      setMsg("Kit loaded. It matches its commitment.");
    }
  }

  const outcome = me && (
    <dl className="rows num">
      {row("Your deposit", <>{bnb(me.deposit)} BNB</>)}
      {me.amount > 0n && row("You asked to spend", <>{bnb(me.amount)} BNB</>)}
      {row(settled ? "Accepted" : "Accepted so far", <>{bnb(me.spend)} BNB</>)}
      {row("Tokens", fmt(me.tokens, 0))}
      {row("Refund", <>{bnb(me.refund)} BNB</>)}
    </dl>
  );

  return (
    <div className="instrument live" data-phase={Math.min(Math.max(l.phase - 1, 0), 3)}>
      <div className="inst-head">
        <div className="card-id">
          <TokenImage launch={l.address} symbol={l.symbol} size={64} v={imageV} onState={setHasImage} />
          <div>
            <h3>{l.name}</h3>
            <span className="muted num">{l.symbol}</span>
            {l.kind === "cas20" && <span className="kind">CAS20</span>}
          </div>
        </div>
        <span className="state"><PhaseMark phase={Math.min(Math.max(l.phase - 1, 0), 3) as 0 | 1 | 2 | 3} size={24} /> {PHASE_LABEL[l.phase]}</span>
      </div>

      {l.kind === "cas20" && <p className="inst-about small">This token follows BNB Chain&rsquo;s CAS20 format and was created with no admin: nobody can mint more, pause it, block a wallet or seize a balance. It carries no compliance checks and is not a regulated asset.</p>}
      {(details || hasImage !== null) && (
        <div className="inst-about stack">
          {details && <TokenDetails d={details} />}
          <Share l={l} />
          {hasImage !== null && w.account?.toLowerCase() === l.creator.toLowerCase() && !w.wrongChain && (
            <ProfileEditor launch={l.address} needsImage={!hasImage} current={details} onSaved={(d) => {
              setImageV(Date.now());
              if (d) setSaved(d);
            }} />
          )}
        </div>
      )}

      <div className="inst-body">
        <dl className="rows num">
          {row("Raise cap", <>{bnb(l.raiseCap)} BNB</>)}
          {row("Minimum raise", <>{bnb(l.minRaise)} BNB</>)}
          {row("Tokens for sale", fmt(l.saleTokens, 0))}
          {row("Tokens for the pool", fmt(l.saleTokens, 0))}
          {row("Creator tokens, locked 30 days", fmt(l.creatorTokens, 0))}
          {row("Fee if you do not reveal", feePct)}
          {row("Deposit sizes", <>{l.tiers.map((t) => bnb(t)).join(", ")} BNB</>)}
          {row("Commit opens", when(l.commitStart))}
          {row("Commit closes", when(l.commitEnd))}
          {row("Reveal closes", when(l.revealEnd))}
          {row("Commitments", String(l.commitCount))}
          {row("Deposits made", <>{bnb(l.totalDeposits)} of {bnb(l.maxTotalDeposits)} BNB</>)}
          {row("Revealed", <>{String(l.revealCount)} of {String(l.commitCount)}</>)}
          {row("Revealed demand", l.phase <= 1 ? "Hidden" : <>{bnb(l.demand)} BNB</>)}
          {row(settled ? "Settlement price" : "Price so far", price ? <>{price} BNB</> : "Not set")}
          {row("Token type", l.kind === "cas20" ? "CAS20, no admin" : "Standard")}
          {row("Token", explorer("address", l.token) ? <a href={explorer("address", l.token)} target="_blank" rel="noreferrer">{short(l.token)}</a> : short(l.token))}
          {row("Launch contract", explorer("address", l.address) ? <a href={explorer("address", l.address)} target="_blank" rel="noreferrer">{short(l.address)}</a> : short(l.address))}
        </dl>

        <div className="action">
          {l.phase === 0 && (
            <>
              <h4>Not open yet</h4>
              <p>Commitments open at the time shown. The rules on this page can no longer change.</p>
            </>
          )}

          {l.phase === 1 && (
            <Gate>
              {me ? (
                <div className="stack">
                  <h4>You are committed</h4>
                  <p>Your deposit is locked and your amount is hidden. Come back when the reveal window opens.</p>
                  <dl className="rows num">{row("Your deposit", <>{bnb(me.deposit)} BNB</>)}</dl>
                  {kit ? (
                    <button type="button" className="btn btn-ghost" onClick={() => download(`ninja-kit-${l.symbol}-${short(kit.buyer)}.json`, kit)}>Save the kit again</button>
                  ) : (
                    <p className="note">This browser has no recovery kit for this commitment. Find the kit file you saved: you will need it to reveal.</p>
                  )}
                </div>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); commit(); }}>
                  <h4>Hide your amount</h4>
                  <fieldset>
                    <legend>Deposit, visible to everyone</legend>
                    <div className="tiers num" style={{ gridTemplateColumns: `repeat(${Math.min(l.tiers.length, 4)}, 1fr)` }}>
                      {l.tiers.map((t, i) => (
                        <label key={i}>
                          <input type="radio" name="tier" checked={i === tier} onChange={() => setTier(i)} />
                          <span>{bnb(t)} BNB</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label className="field">
                    Amount you want to spend, hidden
                    <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={!!amount && !!amountError} className="num" placeholder="0.0" />
                  </label>
                  <p className="err" role="status">{amount ? amountError : ""}</p>
                  <p className="small muted">Your recovery kit downloads first. Then your wallet asks you to send the deposit. The amount must be between half of the deposit and all of it.</p>
                  <button className="btn btn-yellow" disabled={!!amountError || !!busy}>{busy === "commit" ? "Waiting for your wallet" : "Commit"}</button>
                </form>
              )}
            </Gate>
          )}

          {l.phase === 2 && (
            <Gate>
              <div className="stack">
                <h4>Reveal your amount</h4>
                {!me ? (
                  <p>This wallet did not commit to this launch.</p>
                ) : me.amount > 0n ? (
                  <>
                    <p>Revealed. Your amount matched your commitment and counts towards demand.</p>
                    {outcome}
                  </>
                ) : (
                  <>
                    <p>Reveal before the window closes. If you miss it you buy nothing and the no-reveal fee is taken from your deposit.</p>
                    {kit ? (
                      <button type="button" className="btn btn-yellow" disabled={!!busy} onClick={() => send("reveal", call("reveal", [BigInt(kit.amount), kit.salt]), "Revealed.")}>
                        {busy === "reveal" ? "Waiting for your wallet" : <>Reveal {bnb(BigInt(kit.amount))} BNB</>}
                      </button>
                    ) : (
                      <p className="note">No recovery kit found in this browser. Load the kit file you saved when you committed.</p>
                    )}
                    <button type="button" className="btn btn-ghost" onClick={() => file.current?.click()}>Load a recovery kit</button>
                    <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void loadKit(e.target.files?.[0]); e.target.value = ""; }} />
                  </>
                )}
              </div>
            </Gate>
          )}

          {l.phase === 3 && (
            <Gate>
              <div className="stack">
                <h4>Ready to settle</h4>
                <p>The reveal window is over. Anyone can settle the launch: it fixes the price and opens the pool, or refunds everyone if too little was revealed.</p>
                <button type="button" className="btn btn-yellow" disabled={!!busy} onClick={() => send("finalize", call("finalize"), "Settled.")}>
                  {busy === "finalize" ? "Waiting for your wallet" : "Settle the launch"}
                </button>
                {outcome}
              </div>
            </Gate>
          )}

          {l.phase >= 4 && (
            <Gate>
              <div className="stack">
                <h4>{settled ? "Claim and withdraw" : "Withdraw your deposit"}</h4>
                <p>{settled ? "The pool is open. Every buyer paid the same price." : "This launch did not go ahead. Deposits can be withdrawn."}</p>
                {!me ? (
                  <p>This wallet did not commit to this launch.</p>
                ) : (
                  <>
                    {outcome}
                    {me.claimed ? (
                      <p className="note" data-ok="true">You have claimed.</p>
                    ) : (
                      <button type="button" className="btn btn-yellow" disabled={!!busy} onClick={() => send("claim", call("claim"), "Claimed.")}>
                        {busy === "claim" ? "Waiting for your wallet" : settled ? "Claim tokens and refund" : "Withdraw deposit"}
                      </button>
                    )}
                  </>
                )}
              </div>
            </Gate>
          )}
          {msg && <p className="note" role="status">{msg}</p>}
        </div>
      </div>
      <p className="inst-foot">Read directly from the launch contract. Figures refresh every few seconds.</p>
      {settled && <Market l={l} />}
    </div>
  );
}
