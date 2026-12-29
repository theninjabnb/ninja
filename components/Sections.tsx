import { MAINNET_CAS20_FACTORY, MAINNET_FACTORY, STATUS } from "@/lib/site";

/** `stack` puts each value under its label on phones. `prose` is for a short title with a sentence of explanation. */
export function Rows({ items, variant }: { items: readonly (readonly [string, string])[]; variant?: "stack" | "prose" }) {
  return (
    <dl className={variant ? `rows rows-${variant}` : "rows"}>
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function StatusFacts() {
  return (
    <Rows
      variant="stack"
      items={[
        ["Network", STATUS.network],
        ["Contracts", STATUS.contracts],
        ["Factory address", MAINNET_FACTORY],
        ["CAS20 factory address", MAINNET_CAS20_FACTORY],
        ["Source verification", "Exact match on Sourcify"],
        ["Funds cap per launch", STATUS.guardedCap],
        ["Liquidity", STATUS.liquidity],
        ["Standalone mode", STATUS.standalone],
        ["CAS20 launches", STATUS.cas20],
        ["Flap Pool Launch", STATUS.flap],
        ["Four.meme OpenFour", STATUS.openFour],
        ["Zama FHE", STATUS.zama],
      ]}
    />
  );
}

/** What a participant will be able to recompute, and where that stands today. */
export function Checks() {
  const rows: [string, string, string][] = [
    ["Launch parameters", "Read the locked rules before you commit", "Live"],
    ["Commitment integrity", "Hash a revealed amount and salt, compare", "Demo available"],
    ["Revealed demand", "Add up every public reveal", "Demo available"],
    ["Settlement price", "Divide the accepted raise by tokens for sale", "Demo available"],
    ["Allocations and refunds", "Recompute any wallet, down to the last unit", "Demo available"],
    ["Liquidity protection", "Follow the LP tokens to the burn address", "Live"],
  ];
  return (
    <ul className="checks">
      {rows.map(([a, b, c]) => (
        <li key={a}>
          <strong>{a}</strong>
          <span>{b}</span>
          <em data-demo={c === "Demo available"}>{c}</em>
        </li>
      ))}
    </ul>
  );
}

export function Ecosystem() {
  return (
    <div className="eco">
      <ol className="eco-flow">
        <li><strong>Ninja mechanism</strong><span>Commit, then reveal</span></li>
        <li><strong>Settlement</strong><span>One price, pro rata above the cap</span></li>
        <li>
          <strong>Launch infrastructure</strong>
          <ul>
            <li>Standalone<small>Live, with standard and CAS20 tokens</small></li>
            <li>Flap<small>Needs Flap&rsquo;s audit and approval</small></li>
            <li>Four.meme OpenFour<small>Under investigation</small></li>
          </ul>
        </li>
        <li><strong>Liquidity and distribution</strong><span>PancakeSwap V2 pool, planned. LP burned at opening.</span></li>
      </ol>
      <p className="muted">
        All of it targets BNB Smart Chain. Zama&rsquo;s encrypted computation is research for a later version and is not used here. None of
        these projects has endorsed or partnered with Ninja.
      </p>
    </div>
  );
}

export function Limits() {
  const items: [string, string][] = [
    ["Wallet caps are not person caps", "Someone with many wallets can exceed a per-wallet limit. Hiding bids does not prevent that."],
    ["Addresses are public", "This is not anonymity. Wallets, deposits and timing are visible throughout."],
    ["Deposit sizes leak a range", "A deposit shows that a buyer is bidding between half of it and all of it, though not the exact amount."],
    ["Late revealers see earlier reveals", "Someone can wait, watch demand build, and then choose not to reveal. The no-reveal fee makes that cost something. It does not make it impossible."],
    ["The creator's tokens unlock after 30 days", "A creator can hold up to a fifth of the supply. Those tokens are locked for 30 days after opening and can be sold after that."],
    ["Someone can settle and buy in one step", "Settling opens the pool. A bot can settle and buy in the same transaction, before buyers have claimed their tokens."],
    ["Trading after opening is ordinary trading", "Once the pool is live, prices move freely and bots can trade like anyone else."],
    ["Big bids can crowd a launch", "When demand passes the cap everyone is scaled back equally, which rewards bidding high."],
    ["Token profiles are kept by this website", "A token's picture, description and links are not on chain. They are stored by this site, written by the launch's creator, and are not checked by anyone. They say nothing about the token."],
  ];
  return (
    <div className="limits">
      {items.map(([t, d]) => (
        <details key={t}>
          <summary>{t}</summary>
          <p>{d}</p>
        </details>
      ))}
    </div>
  );
}
