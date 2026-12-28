"use client";

// Everything about a token that is not part of the bidding: its picture, description, links, market and sharing.
import { useEffect, useState } from "react";
import type { Address } from "viem";
import { CHAIN, explorer, short } from "@/lib/chain";
import { bnb, useMarket, type LaunchInfo } from "@/lib/launch";
import { usd, usdPrice } from "@/lib/market";
import { NO_DETAILS, cleanDetails, detailErrors, imageUrl, prepareImage, readDetails, saveProfile, type Details } from "@/lib/profile";
import { fmt, fmtPrice } from "@/lib/settlement";
import { explain, signer, watchToken } from "@/lib/wallet";

const MAINNET = CHAIN?.id === 56;

/** A launch's picture, or its first letter when it has none. */
export function TokenImage({ launch, symbol, size = 56, v = 0, onState }: { launch: string; symbol: string; size?: number; v?: number; onState?: (has: boolean) => void }) {
  const [state, setState] = useState<{ key: string; has: boolean | null }>({ key: "", has: null });
  const key = `${launch}:${v}`;
  const has = state.key === key ? state.has : null;
  const done = (ok: boolean) => {
    setState({ key, has: ok });
    onState?.(ok);
  };
  return (
    <span className="token-img" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">
      {has !== true && (symbol[0] ?? "").toUpperCase()}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {has !== false && <img key={key} src={`${imageUrl(launch)}${v ? `?v=${v}` : ""}`} alt="" width={size} height={size} hidden={has !== true} onLoad={() => done(true)} onError={() => done(false)} />}
    </span>
  );
}

/** Lets a creator choose a picture. Hands back a square image ready to send. */
export function ImagePicker({ value, onChange }: { value: Blob | null; onChange: (b: Blob | null) => void }) {
  const [err, setErr] = useState("");
  const [url, setUrl] = useState("");
  return (
    <div className="img-pick">
      <span className="token-img" style={{ width: 72, height: 72 }} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value && url && <img src={url} alt="" width={72} height={72} />}
      </span>
      <div className="stack">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Token image"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setErr("");
            if (!f) return onChange(null);
            prepareImage(f).then(
              (b) => {
                if (url) URL.revokeObjectURL(url);
                setUrl(URL.createObjectURL(b));
                onChange(b);
              },
              (x) => {
                onChange(null);
                setErr((x as Error).message);
              },
            );
          }}
        />
        <span className="small muted">PNG, JPEG or WebP. It is cropped to a square and shrunk to 512 pixels.</span>
        {err && <span className="err">{err}</span>}
      </div>
    </div>
  );
}

const DETAIL_FIELDS: [keyof Details, string, string][] = [
  ["description", "Description (optional)", "What the token is, in a few sentences"],
  ["website", "Website (optional)", "https://"],
  ["x", "X account (optional)", "https://x.com/"],
  ["telegram", "Telegram (optional)", "https://t.me/"],
];

/** The description and link inputs, shared by the wizard and the launch page. */
export function DetailFields({ value, onChange }: { value: Details; onChange: (d: Details) => void }) {
  const errors = detailErrors(cleanDetails(value));
  return (
    <>
      {DETAIL_FIELDS.map(([k, label, hint]) => (
        <label className="field" key={k}>
          {label}
          {k === "description" ? (
            <textarea rows={3} maxLength={600} value={value[k]} placeholder={hint} onChange={(e) => onChange({ ...value, [k]: e.target.value })} />
          ) : (
            <input value={value[k]} placeholder={hint} inputMode="url" aria-invalid={!!errors[k]} onChange={(e) => onChange({ ...value, [k]: e.target.value })} />
          )}
          {errors[k] && <span className="err">{errors[k]}</span>}
        </label>
      ))}
    </>
  );
}

/** Reads a launch's description and links. `v` forces a fresh read after an edit. */
export function useDetails(launch: string | null, v = 0): Details | null {
  const [s, setS] = useState<{ key: string; d: Details | null }>({ key: "", d: null });
  const key = `${launch}:${v}`;
  useEffect(() => {
    if (!launch) return;
    let live = true;
    readDetails(launch).then((d) => live && setS({ key, d }));
    return () => {
      live = false;
    };
  }, [launch, key]);
  return s.key === key ? s.d : null;
}

/** The description and links as buyers see them. */
export function TokenDetails({ d }: { d: Details }) {
  const links: [string, string][] = [["Website", d.website], ["X", d.x], ["Telegram", d.telegram]];
  return (
    <div className="token-about stack">
      {d.description && <p>{d.description}</p>}
      {links.some(([, u]) => u) && (
        <p className="token-links">
          {links.filter(([, u]) => u).map(([label, u]) => (
            <a key={label} href={u} target="_blank" rel="noopener noreferrer nofollow">{label}</a>
          ))}
        </p>
      )}
      <p className="small muted">Written by the launch&rsquo;s creator and not checked by anyone.</p>
    </div>
  );
}

/** For the launch's creator: add a picture if there is none, and write or edit the description and links. */
export function ProfileEditor({ launch, needsImage, current, onSaved }: { launch: Address; needsImage: boolean; current: Details | null; onSaved: (saved: Details | null) => void }) {
  const [open, setOpen] = useState(false);
  const [image, setImage] = useState<Blob | null>(null);
  const [details, setDetails] = useState<Details | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const d = details ?? current ?? NO_DETAILS;
  const bad = Object.keys(detailErrors(cleanDetails(d))).length > 0;
  const changed = details !== null && JSON.stringify(cleanDetails(details)) !== JSON.stringify(current ?? NO_DETAILS);

  async function save() {
    const s = signer();
    if (!s || bad || (!image && !changed)) return;
    setBusy(true);
    setMsg("");
    try {
      const saved = changed ? cleanDetails(d) : null;
      await saveProfile(launch, s, image, saved);
      setOpen(false);
      setImage(null);
      setDetails(null);
      onSaved(saved);
    } catch (e) {
      setMsg(explain(e));
    }
    setBusy(false);
  }

  if (!open)
    return (
      <div className="note creator-bar">
        <span>{needsImage ? "You created this launch. It has no token image yet." : "You created this launch."}</span>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(true)}>{needsImage ? "Add image and details" : "Edit description and links"}</button>
      </div>
    );
  return (
    <div className="note stack">
      <strong>Token profile</strong>
      {needsImage && (
        <div className="field">
          Token image
          <ImagePicker value={image} onChange={setImage} />
          <span className="small muted">The image cannot be changed once saved.</span>
        </div>
      )}
      <DetailFields value={d} onChange={setDetails} />
      <p className="small">Your wallet will ask for a signature, which costs nothing. The profile is kept by this website, not on chain.</p>
      <div className="btn-row">
        <button type="button" className="btn" disabled={busy || bad || (!image && !changed)} onClick={save}>{busy ? "Waiting for your wallet" : "Save profile"}</button>
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}

function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost"
      onClick={() =>
        navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        })
      }
    >
      {done ? "Copied" : label}
    </button>
  );
}

/** Copy the page link, or post it. */
export function Share({ l }: { l: LaunchInfo }) {
  const url = typeof window === "undefined" ? "" : window.location.href;
  const text = `${l.name} (${l.symbol}) on Ninja: hidden bids, one price for everyone.`;
  return (
    <div className="btn-row">
      <Copy text={url} label="Copy link" />
      <a className="btn btn-ghost" href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Share on X</a>
    </div>
  );
}

/** Shown once the pool is open: live price, value, liquidity, a chart and where to trade. */
export function Market({ l }: { l: LaunchInfo }) {
  const m = useMarket(l.address, l.token, l.pair).data;
  const [msg, setMsg] = useState("");
  const link = (kind: "address", a: string) => (explorer(kind, a) ? <a href={explorer(kind, a)} target="_blank" rel="noreferrer">{short(a)}</a> : short(a));
  const both = (amount: bigint) => <>{bnb(amount, 4)} BNB{m?.bnbUsd ? ` (${usd(amount, m.bnbUsd)})` : ""}</>;
  return (
    <section className="market stack">
      <h3>Trading</h3>
      <p className="muted">The pool is open on PancakeSwap. These figures are read from the pool and change with every trade.</p>
      <dl className="rows num">
        <div>
          <dt>Price</dt>
          <dd>{m ? <>{fmtPrice(m.poolBnb, m.poolTokens, 12)} BNB{m.bnbUsd ? ` (${usdPrice(m.poolBnb, m.poolTokens, m.bnbUsd)})` : ""}</> : "Reading"}</dd>
        </div>
        <div>
          <dt>Market value of all tokens</dt>
          <dd>{m ? both(m.marketCapBnb) : "Reading"}</dd>
        </div>
        <div>
          <dt>Liquidity in the pool</dt>
          <dd>{m ? <>{both(m.poolBnb * 2n)}, burned</> : "Reading"}</dd>
        </div>
        <div>
          <dt>Total supply</dt>
          <dd>{m ? fmt(m.supply, 0) : "Reading"}</dd>
        </div>
        <div>
          <dt>Token</dt>
          <dd>{link("address", l.token)}</dd>
        </div>
        <div>
          <dt>Pool</dt>
          <dd>{link("address", l.pair)}</dd>
        </div>
      </dl>
      <div className="btn-row">
        {MAINNET && <a className="btn btn-yellow" href={`https://pancakeswap.finance/swap?chain=bsc&outputCurrency=${l.token}`} target="_blank" rel="noopener noreferrer">Trade on PancakeSwap</a>}
        {MAINNET && <a className="btn btn-ghost" href={`https://dexscreener.com/bsc/${l.pair}`} target="_blank" rel="noopener noreferrer">Open on DexScreener</a>}
        <Copy text={l.token} label="Copy token address" />
        <button type="button" className="btn btn-ghost" onClick={() => watchToken(l.token, l.symbol, imageUrl(l.address)).then((ok) => setMsg(ok ? "" : "Your wallet did not add the token."), (e) => setMsg(explain(e)))}>Add to wallet</button>
      </div>
      {msg && <p className="note" role="status">{msg}</p>}
      {MAINNET && (
        <>
          <iframe className="chart" title={`${l.symbol} price chart from DexScreener`} loading="lazy" src={`https://dexscreener.com/bsc/${l.pair}?embed=1&theme=light&chartTheme=light&info=0&trades=0`} />
          <p className="small muted">The chart comes from DexScreener and can take a few minutes to appear after the pool opens. Trading happens on PancakeSwap, outside this site.</p>
        </>
      )}
    </section>
  );
}
