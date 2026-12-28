"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { decodeEventLog, type Address } from "viem";
import { factoryAbi } from "@/lib/abi";
import { CAS20_FACTORY, CHAIN, CHAIN_LABEL, FACTORY, LIVE, publicClient, type TokenKind } from "@/lib/chain";
import { download } from "@/lib/kit";
import { bnb } from "@/lib/launch";
import { fmt, fmtPrice, parseUnits } from "@/lib/settlement";
import { NO_DETAILS, cleanDetails, detailErrors, hasDetails, saveProfile, type Details } from "@/lib/profile";
import { explain, signer, useWallet } from "@/lib/wallet";
import { DetailFields, ImagePicker, TokenImage } from "./Token";

const FIELDS = {
  name: ["Token name", "", "text"],
  symbol: ["Symbol", "", "text"],
  supply: ["Total supply", "1000000000", "num"],
  sale: ["Tokens for sale", "450000000", "num"],
  cap: ["Raise cap, BNB", "5", "num"],
  min: ["Minimum raise, BNB", "1", "num"],
  tiers: ["Deposit sizes, BNB, separated by commas", "0.5, 1, 2", "text"],
  limit: ["Deposit limit, BNB", "10", "num"],
  fee: ["Fee for not revealing, percent", "5", "num"],
  startIn: ["Opens in, minutes", "30", "num"],
  commit: ["Commit window, hours", "24", "num"],
  reveal: ["Reveal window, hours", "12", "num"],
} as const;
type Key = keyof typeof FIELDS;

const STEPS: { title: string; hint: string; keys: Key[] }[] = [
  { title: "Identity", hint: "What buyers will recognise. Name and symbol become permanent.", keys: ["name", "symbol"] },
  { title: "Economics", hint: "The pool always receives the same number of tokens as the sale, so it opens at the price buyers paid. What is left is your creator share, locked for 30 days.", keys: ["supply", "sale", "cap", "min"] },
  { title: "Rules", hint: "These lock the moment the launch is published. Nobody can change them afterwards, including you.", keys: ["tiers", "limit", "fee", "startIn", "commit", "reveal"] },
  { title: "Review", hint: "Read every rule once more before it becomes permanent.", keys: [] },
];
const ONE = 10n ** 18n;
const HOUR = 3600n;

export function Wizard() {
  const w = useWallet();
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [v, setV] = useState(() => Object.fromEntries(Object.entries(FIELDS).map(([k, f]) => [k, f[1]])) as Record<Key, string>);
  const [kind, setKind] = useState<TokenKind>("standard");
  const target = kind === "cas20" ? CAS20_FACTORY : FACTORY;
  const [guards, setGuards] = useState<Partial<Record<TokenKind, bigint>>>({});
  const guard = guards[kind] ?? null;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [made, setMade] = useState<Address | null>(null);
  const [image, setImage] = useState<Blob | null>(null);
  const [details, setDetails] = useState<Details>(NO_DETAILS);
  const [imageState, setImageState] = useState<"" | "saving" | "saved" | "failed">("");
  const [imageMsg, setImageMsg] = useState("");
  const n = (k: Key) => parseUnits(v[k]);

  useEffect(() => {
    if (target) publicClient!.readContract({ address: target, abi: factoryAbi, functionName: "guardedLimit" }).then((g) => setGuards((p) => ({ ...p, [kind]: g })), () => {});
  }, [kind, target]);

  const tierList = v.tiers.split(",").map((t) => parseUnits(t));
  const tiersOk = tierList.length >= 1 && tierList.length <= 8 && tierList.every((t, i) => t !== null && t >= ONE / 1000n && (i === 0 || t > tierList[i - 1]!));
  const secs = (k: Key) => ((n(k) ?? 0n) * HOUR) / ONE; // hours to whole seconds

  // These checks mirror the contract, so a launch that passes here is accepted there.
  const errors: Partial<Record<Key, string>> = {};
  if (!v.name.trim()) errors.name = "Give the token a name";
  if (!/^[A-Za-z0-9]{2,10}$/.test(v.symbol)) errors.symbol = "Use 2 to 10 letters or numbers";
  for (const k of ["supply", "sale", "cap", "min", "limit", "startIn", "commit", "reveal"] as const) if (!n(k)) errors[k] = "Enter a number above 0";
  if (n("fee") === null || n("fee")! > 10n * ONE) errors.fee = "Enter a number from 0 to 10";
  const creator = errors.supply || errors.sale ? null : n("supply")! - 2n * n("sale")!;
  if (creator !== null && creator < 0n) errors.sale = "The sale and the pool together need twice this many tokens";
  else if (creator !== null && creator > n("sale")! / 2n) errors.sale = "The creator share may be at most half of the tokens for sale. Sell more, or lower the supply.";
  if (!errors.supply && n("supply")! > 5_000_000_000_000_000n * ONE) errors.supply = "This supply is too large for a pool";
  if (!errors.min && !errors.cap && n("min")! > n("cap")!) errors.min = "The minimum is above the cap";
  else if (!errors.min && !errors.cap && n("min")! * 10n < n("cap")!) errors.min = "The minimum must be at least a tenth of the cap";
  if (!tiersOk) errors.tiers = "List 1 to 8 sizes from smallest to largest, each at least 0.001";
  if (!errors.limit && !errors.cap && n("limit")! < n("cap")!) errors.limit = "The deposit limit must be at least the raise cap";
  else if (!errors.limit && tiersOk && tierList[tierList.length - 1]! > n("limit")!) errors.limit = "The largest deposit size is above the deposit limit";
  else if (!errors.limit && guard !== null && n("limit")! > guard) errors.limit = "This is above the guarded limit for every launch";
  if (!errors.commit && (secs("commit") < 600n || secs("commit") > 30n * 24n * HOUR)) errors.commit = "Use between 10 minutes and 30 days";
  if (!errors.reveal && (secs("reveal") < HOUR || secs("reveal") > 30n * 24n * HOUR)) errors.reveal = "Use between 1 hour and 30 days";
  if (!errors.startIn && n("startIn")! > 30n * 24n * 60n * ONE) errors.startIn = "Use at most 30 days";

  const detailsBad = Object.keys(detailErrors(cleanDetails(details))).length > 0;
  const bad = STEPS[step].keys.some((k) => errors[k]) || (step === 0 && detailsBad);
  const complete = Object.keys(errors).length === 0 && !detailsBad;
  const hasProfile = !!image || hasDetails(cleanDetails(details));
  const show = (k: Key, unit = "") => (errors[k] ? "Not set" : `${FIELDS[k][2] === "num" ? fmt(n(k)!, 0) : v[k]}${unit}`);

  const summary: [string, string][] = [
    ...(CAS20_FACTORY ? [["Token type", kind === "cas20" ? "CAS20, no admin" : "Standard"] as [string, string]] : []),
    ["Token image", image ? "Chosen" : "None"],
    ["Description and links", hasDetails(cleanDetails(details)) ? "Added" : "None"],
    ["Token", errors.name ? "Not set" : `${v.name}${errors.symbol ? "" : ` (${v.symbol.toUpperCase()})`}`],
    ["Total supply", show("supply")],
    ["For sale", show("sale")],
    ["For the pool", show("sale")],
    ["Creator share, locked 30 days", creator === null || creator < 0n ? "Not set" : `${fmt(creator, 0)} (${fmt((creator * 100n * ONE) / n("supply")!, 1)}%)`],
    ["Raise", errors.cap || errors.min ? "Not set" : `${v.min} to ${v.cap} BNB`],
    ["Price at the cap", errors.cap || errors.sale ? "Not set" : `${fmtPrice(n("cap")!, n("sale")!, 10)} BNB`],
    ["Deposit sizes", errors.tiers ? "Not set" : `${v.tiers} BNB`],
    ["Windows", errors.commit || errors.reveal ? "Not set" : `${v.commit} h commit, ${v.reveal} h reveal`],
    ["Fee for not revealing", errors.fee ? "Not set" : `${v.fee}%`],
    ["Launch fee", "None"],
  ];

  // The image is saved after the launch exists, because only then is there an address to attach it to.
  async function saveImage(launch: Address) {
    const s = signer();
    if (!s || !hasProfile) return;
    setImageState("saving");
    setImageMsg("");
    try {
      await saveProfile(launch, s, image, hasDetails(cleanDetails(details)) ? cleanDetails(details) : null);
      setImageState("saved");
    } catch (e) {
      setImageState("failed");
      setImageMsg(explain(e));
    }
  }

  async function publish() {
    const s = signer();
    if (!s || !w.account || !complete || !target) return;
    setBusy(true);
    setMsg("");
    try {
      const now = (await publicClient!.getBlock()).timestamp;
      const commitStart = now + (n("startIn")! * 60n) / ONE + 60n; // a minute of slack for the transaction to land
      const commitEnd = commitStart + secs("commit");
      const config = {
        creator: w.account,
        name: v.name.trim(),
        symbol: v.symbol.toUpperCase(),
        saleTokens: n("sale")!,
        creatorTokens: creator!,
        raiseCap: n("cap")!,
        minRaise: n("min")!,
        maxTotalDeposits: n("limit")!,
        noRevealFeeBps: (n("fee")! * 100n) / ONE,
        tiers: tierList as bigint[],
        commitStart,
        commitEnd,
        revealEnd: commitEnd + secs("reveal"),
      };
      const hash = await s.writeContract({ address: target, abi: factoryAbi, functionName: "createLaunch", args: [config], chain: CHAIN, account: s.account! });
      const receipt = await publicClient!.waitForTransactionReceipt({ hash });
      let launch: Address | null = null;
      for (const log of receipt.logs) {
        try {
          const ev = decodeEventLog({ abi: factoryAbi, data: log.data, topics: log.topics });
          if (ev.eventName === "LaunchCreated") launch = ev.args.launch;
        } catch {}
      }
      if (receipt.status !== "success") setMsg("The transaction failed on chain.");
      if (launch) {
        setMade(launch);
        if (hasProfile) void saveImage(launch);
      }
    } catch (e) {
      setMsg(explain(e));
    }
    setBusy(false);
  }

  if (made)
    return (
      <div className="panel stack">
        <h2>Your launch is published</h2>
        <p>Its rules are now permanent. Share the launch page so buyers can commit when the window opens.</p>
        {imageState === "saving" && <p className="note" role="status">Saving the token profile. Your wallet will ask for a signature, which costs nothing.</p>}
        {imageState === "saved" && (
          <p className="card-id" role="status">
            <TokenImage launch={made} symbol={v.symbol} size={48} v={1} /> Token profile saved.
          </p>
        )}
        {imageState === "failed" && (
          <div className="note stack" role="status">
            <p>The launch is published, but the token profile was not saved: {imageMsg}</p>
            <div className="btn-row">
              <button type="button" className="btn" onClick={() => saveImage(made)}>Try saving the profile again</button>
            </div>
            <p className="small">You can also add it later from the launch page with the same wallet.</p>
          </div>
        )}
        <div className="btn-row">
          <Link href={`/launch?a=${made}`} className="btn btn-yellow">Open the launch page</Link>
        </div>
      </div>
    );

  return (
    <div className="wizard">
      <ol className="wiz-steps">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button type="button" aria-current={i === step ? "step" : undefined} disabled={i > step && STEPS.slice(0, i).some((p) => p.keys.some((k) => errors[k]))} onClick={() => setStep(i)}>
              <span className="num">{i + 1}</span> {s.title}
            </button>
          </li>
        ))}
      </ol>

      <form
        className="wiz-main"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (bad) return setTried(true);
          setTried(false);
          if (step < 3) setStep(step + 1);
        }}
      >
        <h2>{STEPS[step].title}</h2>
        <p className="muted">{STEPS[step].hint}</p>
        {STEPS[step].keys.map((k) => (
          <label className="field" key={k}>
            {FIELDS[k][0]}
            <input
              value={v[k]}
              inputMode={FIELDS[k][2] === "num" ? "decimal" : "text"}
              className={FIELDS[k][2] === "num" ? "num" : undefined}
              aria-invalid={!!errors[k] && (tried || FIELDS[k][2] === "num")}
              onChange={(e) => setV({ ...v, [k]: e.target.value })}
            />
            {errors[k] && (tried || FIELDS[k][2] === "num" || v[k]) && <span className="err">{errors[k]}</span>}
          </label>
        ))}
        {step === 0 && CAS20_FACTORY && (
          <fieldset className="field kind-pick">
            <legend>Token type</legend>
            <label>
              <input type="radio" name="kind" checked={kind === "standard"} onChange={() => setKind("standard")} />
              <span><strong>Standard</strong> An ordinary fixed-supply token, as every Ninja launch has used so far.</span>
            </label>
            <label>
              <input type="radio" name="kind" checked={kind === "cas20"} onChange={() => setKind("cas20")} />
              <span><strong>CAS20</strong> The same launch, with the token made in BNB Chain&rsquo;s CAS20 format. It is created with no admin, so nobody can mint more, pause it, block a wallet or seize a balance. It carries no compliance checks.</span>
            </label>
            <span className="small muted">The token type cannot be changed after publishing.</span>
          </fieldset>
        )}
        {step === 0 && (
          <div className="field">
            Token image (optional)
            <ImagePicker value={image} onChange={setImage} />
            <span className="small muted">Saved when you publish. It is kept by this website, not on chain, and cannot be changed afterwards.</span>
          </div>
        )}
        {step === 0 && <DetailFields value={details} onChange={setDetails} />}
        {step === 0 && <p className="small muted">The description and links are also kept by this website, not on chain. You can edit them later from the launch page.</p>}
        {step === 2 && guard !== null && (
          <p className="small muted">Guarded limit for every launch: <span className="num">{bnb(guard)}</span> BNB</p>
        )}
        {step === 3 && !LIVE && (
          <div className="note">
            Publishing is not possible in this build: the contracts are written and tested but not deployed. You can save this draft as a file to come back to. <Link href="/security">See build status</Link>
          </div>
        )}
        {step === 3 && LIVE && (
          <div className="note">
            <strong>{CHAIN_LABEL}.</strong> Publishing creates the token and the launch contract in one transaction. It cannot be undone or edited.
          </div>
        )}
        {msg && <p className="note" role="status">{msg}</p>}
        <div className="btn-row">
          {step > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          {step < 3 ? (
            <button className="btn">Continue</button>
          ) : (
            <>
              {LIVE &&
                (!w.account ? (
                  <button type="button" className="btn btn-yellow" onClick={() => w.connect().catch((e) => setMsg(explain(e)))}>Connect wallet</button>
                ) : w.wrongChain ? (
                  <button type="button" className="btn btn-yellow" onClick={() => w.switchChain().catch((e) => setMsg(explain(e)))}>Switch network</button>
                ) : (
                  <button type="button" className="btn btn-yellow" disabled={!complete || busy} onClick={publish}>{busy ? "Waiting for your wallet" : "Publish launch"}</button>
                ))}
              <button type="button" className="btn btn-ghost" disabled={!complete} onClick={() => download(`${v.symbol.toUpperCase()}-launch-draft.json`, { kind: "ninja-launch-draft", ...v, ...cleanDetails(details) })}>
                Save draft as a file
              </button>
            </>
          )}
        </div>
      </form>

      <aside className="wiz-sum">
        <h3>Your launch</h3>
        <dl className="rows num">
          {summary.map(([k, x]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{x}</dd>
            </div>
          ))}
        </dl>
        <p className="small">The rules become permanent when the launch is published. The image, description and links are kept by this website, not on chain.</p>
      </aside>
    </div>
  );
}
