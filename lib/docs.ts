// The written documents. Plain data, so each page renders the same way and every paragraph is one piece of text.
// Keep these in step with lib/site.ts: nothing here may claim more than the build status does.

export type Block =
  | { h: string }
  | { p: string }
  | { ul: string[] }
  | { ol: string[] }
  | { code: string }
  | { rows: [string, string][] }
  | { note: string }
  | { qa: [string, string][] };

export type Doc = { slug: string; title: string; summary: string; kind: string; blocks: Block[] };

export const UPDATED = "20 December 2026";

const litepaper: Doc = {
  slug: "litepaper",
  title: "Litepaper",
  kind: "2 minute read",
  summary: "Ninja in one page, in plain words.",
  blocks: [
    { p: "Ninja is a way to launch a token on BNB Chain where being fast gives you no advantage. Everyone who joins during the launch window pays the same starting price." },
    { h: "The problem" },
    { p: "In most token launches the price goes up with every purchase. Whoever buys first pays the least. Bots are built to be first, so ordinary buyers pay more, and often end up buying from those bots a few seconds later." },
    { h: "The idea" },
    { ol: [
      "Commit. You lock a deposit and send a hidden amount. Nobody can see exactly how much you want to buy.",
      "Reveal. After the window closes, everyone shows their amount. It is too late for anyone to react.",
      "Settle. One price is worked out for everybody. If too many people want in, everyone is scaled back by the same share.",
      "Open. Trading starts at that same price. You collect your tokens and take back any deposit you did not use.",
    ] },
    { h: "What you get" },
    { ul: [
      "The same starting price as every other buyer in the window.",
      "No reward for being first and no penalty for being last.",
      "A result you can check yourself from public numbers.",
      "A refund of whatever part of your deposit was not used.",
    ] },
    { h: "What Ninja does not do" },
    { ul: [
      "It does not hide who you are. Wallet addresses are always public.",
      "It does not stop one person from using many wallets.",
      "It does not control the price after trading opens. From then on it is a normal market.",
      "It does not promise profit.",
    ] },
    { h: "Where it stands today" },
    { p: "The website and the smart contracts are written and tested, and the factory contract is deployed on BNB Smart Chain. A launch can create a standard token or a CAS20 token, BNB Chain's Compliant Asset Standard format. This paper describes a launch method. It does not describe or offer a Ninja token." },
    { note: "Want the detail? Read the whitepaper. Want to see it happen? Open the Dojo on the How it works page." },
  ],
};

const whitepaper: Doc = {
  slug: "whitepaper",
  title: "Whitepaper",
  kind: "Draft 0.2",
  summary: "The full design: rules, arithmetic, privacy, limits and what is still undecided.",
  blocks: [
    { note: "This is a working draft. The contracts it describes are deployed on BNB Smart Chain. Nothing here is an offer to sell anything." },
    { h: "1. Summary" },
    { p: "Ninja is a hidden-bid launch method for tokens on BNB Smart Chain. Buyers commit to an amount without showing it, reveal the amount after the commitment window closes, and are then settled together at a single price. If demand is higher than the raise cap, every buyer is scaled back by the same ratio. The pool opens at the price buyers paid." },
    { h: "2. The problem with first-come launches" },
    { p: "Many launchpads sell along a price curve: each purchase moves the price up for the next buyer. This turns a launch into a race. The order of transactions inside the first blocks decides who pays least, and that order can be bought or engineered by automated traders." },
    { p: "Three things follow. Buyers who are not running bots pay more for the same token. Purchase sizes are visible as they arrive, so others can react to them. And the final result can only be understood by replaying the whole trade history." },
    { h: "3. Design goals" },
    { ul: [
      "One price. Every accepted buyer in a launch pays the same price per token.",
      "Order does not matter. Inside the commitment window, arriving earlier or later changes nothing.",
      "Sizes stay hidden until it is too late to react to them.",
      "Anyone can recompute the outcome from public data.",
      "Rules cannot change once commitments open.",
      "Honesty about limits. The design says plainly what it does not solve.",
    ] },
    { h: "4. How a launch runs" },
    { p: "Before a launch, the creator fixes the token supply, the number of tokens for sale, the smallest and largest raise, the deposit sizes, the deposit limit, the fee for not revealing, and the length of the commitment and reveal windows. These lock when the launch is published. The pool always receives the same number of tokens as the sale." },
    { rows: [
      ["Commit", "A buyer picks a deposit tier and locks that deposit together with a commitment: a hash of their amount and a secret random value. The deposit and the hash are public. The amount is not."],
      ["Reveal", "After the commitment window closes, each buyer publishes their amount and secret value. The contract checks them against the stored hash. A buyer who does not reveal buys nothing and pays the no-reveal fee."],
      ["Settle", "The contract adds up the revealed amounts and works out the accepted raise and the price. If less than the minimum raise was revealed, the launch is cancelled and deposits are returned."],
      ["Open", "Accepted funds and the liquidity tokens form the pool at the settlement price. Buyers claim tokens and withdraw refunds. Normal trading begins."],
    ] },
    { h: "5. Settlement rules" },
    { p: "Settlement uses whole-number arithmetic with 18 decimal places. Division rounds down." },
    { code: "accepted = min(demand, cap)\nprice    = accepted / saleTokens\n\n// for each buyer\nspend    = intent * accepted / demand\ntokens   = spend * saleTokens / accepted\nrefund   = deposit - spend" },
    { p: "Rounding always favours the refund: anything lost when a buyer's spend is rounded down stays in that buyer's refund. Token amounts are rounded down too, so a few indivisible units of the sale can remain unsold. A buyer who never reveals buys nothing and gets the deposit back less the no-reveal fee." },
    { p: "One wei per revealing buyer is held back from the pool so that every refund is covered after rounding." },
    { h: "6. A worked example" },
    { p: "Five buyers reveal 0.30, 0.80, 1.60, 0.45 and 1.00 BNB. A sixth does not reveal. The raise cap is 3 BNB and 300,000,000 tokens are for sale." },
    { rows: [
      ["Revealed demand", "4.15 BNB"],
      ["Accepted raise", "3.00 BNB, the cap"],
      ["Share of each bid filled", "72.28%"],
      ["Price", "0.00000001 BNB per token"],
      ["Buyer who asked for 1.60 BNB", "Spends 1.156626 BNB, receives 115,662,650 tokens, gets 0.843373 BNB back from a 2 BNB deposit"],
      ["Buyer who did not reveal", "Receives no tokens and gets the deposit back, less the launch's no-reveal fee"],
    ] },
    { p: "You can reproduce these figures on the Verify page." },
    { h: "7. What is hidden and what is public" },
    { rows: [
      ["Always public", "Wallet address, deposit and its tier, the commitment hash, the time of each transaction, all launch rules."],
      ["Hidden during commitment", "The amount each buyer intends to spend, their secret value, and therefore total demand."],
      ["Public after reveal", "Every revealed amount, total demand, the price, and each buyer's tokens and refund."],
      ["Never revealed", "The amount behind a commitment that was not revealed."],
    ] },
    { p: "Ninja provides hidden bid sizes for a limited time. It does not provide anonymity." },
    { h: "8. Deposit tiers" },
    { p: "A deposit must be at least as large as the hidden amount, or a buyer could bid without being able to pay. If each buyer deposited exactly their amount, the deposit would reveal the bid. Ninja therefore uses a small set of standard tiers. A deposit shows a range, not the amount. This is a deliberate trade: the range leaks, the exact size does not." },
    { p: "The amount must be at least half of the deposit. Without that rule, someone could fill a launch's deposit limit with large deposits, reveal almost nothing, and take the whole sale for very little." },
    { h: "The no-reveal fee" },
    { p: "Each launch sets a fee of 0 to 10 percent that is kept from a deposit whose owner never reveals. It exists so that locking up a launch and walking away is not free. When the launch opens, these fees go into the pool. When the launch is cancelled for low demand, they are destroyed, so nobody profits from a failed launch." },
    { h: "9. Liquidity at opening" },
    { p: "All accepted funds and as many tokens as were sold go into a PancakeSwap V2 pool, so the opening price equals the settlement price. The pool tokens are sent to a dead address so the liquidity cannot be withdrawn. The creator receives no BNB from the raise. The creator's tokens, at most a fifth of the supply, are locked for 30 days after opening." },
    { h: "10. Safety rules for the contracts" },
    { ul: [
      "No administrator can withdraw buyer funds. Deposits leave only as accepted purchases or refunds.",
      "No contract has an owner or an administrator.",
      "Launch rules lock when the launch is published.",
      "A hard limit on funds per launch is fixed in the factory. Raising it means deploying a new factory.",
      "If a launch is not settled within three days of the reveal closing, anyone can cancel it and every deposit is refunded in full.",
      "No upgradeable proxies. Changing the code means deploying and reviewing a new contract.",
    ] },
    { h: "11. Known limits" },
    { ul: [
      "Wallet limits are not person limits. Someone with many wallets can exceed a per-wallet limit.",
      "Addresses, deposits and timing are public throughout.",
      "A deposit reveals a range: the bid is between half of it and all of it.",
      "Someone who reveals late can see earlier reveals and choose not to reveal. The no-reveal fee makes that cost something, but does not prevent it.",
      "Settling opens the pool, so a bot can settle and buy in one transaction before buyers have claimed.",
      "The creator's tokens can be sold once their 30 day lock ends.",
      "When demand exceeds the cap, everyone is scaled back equally. This rewards bidding high, so large bidders can crowd a launch.",
      "After the pool opens, the price moves freely and automated traders can trade like anyone else.",
      "A launch may limit total deposits. Once that limit is reached, later commitments are not admitted.",
    ] },
    { h: "12. Where Ninja can run" },
    { rows: [
      ["Standalone", "Ninja's own launch contracts. Live on BNB Smart Chain."],
      ["CAS20 tokens", "A launch can create its token in BNB Chain's CAS20 format instead of the standard one. The token is made by the chain's own CAS20 factory with no admin and a supply cap equal to its supply, so nobody can mint more, pause it, block a wallet or seize a balance. These launches use none of CAS20's issuer controls: they carry no compliance checks and are not regulated assets."],
      ["Flap", "A possible route through Flap's launch infrastructure. It would need Flap's audit and approval."],
      ["Four.meme OpenFour", "Under investigation."],
      ["Encrypted bids", "Zama's encrypted computation could one day hide bids without a reveal step. This is research only."],
    ] },
    { p: "None of these projects has endorsed or partnered with Ninja." },
    { h: "13. Not decided yet" },
    { ul: [
      "Whether Ninja charges a launch fee. This version charges none.",
      "The size of the per-launch cap during the guarded period.",
      "The final list of deposit tiers.",
      "What happens to tokens left unsold by rounding or by low demand.",
    ] },
    { h: "14. Status" },
    { p: "The website, the simulator and the contracts exist, and the contracts pass their tests, including opening a pool against the real PancakeSwap contracts on a copy of BNB Smart Chain. The factory is deployed on BNB Smart Chain with a limit of 10 BNB per launch. See the roadmap for the order of work." },
    { h: "15. Disclaimer" },
    { p: "This document is for information only. It is not financial, legal or investment advice, and it is not an offer or invitation to buy any token. It does not describe or offer a Ninja token. Token launches are risky and you can lose everything you put in." },
  ],
};

const faq: Doc = {
  slug: "faq",
  title: "Questions and answers",
  kind: "FAQ",
  summary: "Short answers to what people ask first.",
  blocks: [
    { qa: [
      ["What is Ninja?", "A way to launch a token on BNB Chain where every buyer in the launch window pays the same starting price, and nobody gains by being first."],
      ["Can I use it today?", "Yes. The contracts are live on BNB Smart Chain. You can also try the demonstration launch, which uses no real money."],
      ["Why are amounts hidden?", "So nobody can see a large order coming and jump in front of it. Amounts are shown only after the window closes, when it is too late to react."],
      ["Is my wallet hidden?", "No. Your wallet address, your deposit and the time you joined are public. Only the amount you want to buy is hidden, and only until the reveal."],
      ["What is the deposit for?", "It proves you can pay for your hidden amount. You choose a standard size, and your amount must be between half of it and all of it. Whatever is not used comes back to you."],
      ["What if I forget to reveal?", "You buy nothing, and the launch's no-reveal fee is taken from your deposit before it is returned. That is why the site asks you to save a recovery kit when you commit."],
      ["What is a recovery kit?", "A small file holding your amount and a secret value. You need it to reveal. Keep it private: anyone who has it can see your hidden amount."],
      ["What happens if too many people want to buy?", "Everyone is scaled back by the same share. If the launch can accept 72% of what was asked for, every buyer gets 72% of their request and a refund for the rest."],
      ["Does Ninja stop bots?", "It removes the advantage of being fast during the launch. It does not stop bots from trading after the pool opens, and it does not stop one person from using several wallets."],
      ["Will the price go up after launch?", "Nobody can know. Ninja only sets a fair starting price. After opening, the market decides and the price can fall as well as rise."],
      ["Is there a Ninja token?", "These documents describe a launch method. They do not describe or offer a Ninja token."],
      ["Does Ninja support CAS20?", "Yes. When you create a launch you can choose a CAS20 token, BNB Chain's Compliant Asset Standard format, instead of the standard token. Ninja creates it with no admin, so nobody can mint more, pause it, block a wallet or seize a balance. It carries no compliance checks and is not a regulated asset."],
      ["Is Ninja part of BNB Chain?", "No. Ninja is an independent project that is being built for BNB Smart Chain. It is not affiliated with or endorsed by BNB Chain."],
    ] },
  ],
};

const glossary: Doc = {
  slug: "glossary",
  title: "Glossary",
  kind: "Plain words",
  summary: "The terms used on this site, explained simply.",
  blocks: [
    { rows: [
      ["Commit", "The first step. You lock a deposit and send a hidden version of your amount."],
      ["Commitment", "A scrambled fingerprint of your amount. It proves later that you did not change your mind."],
      ["Reveal", "The second step. You show your amount and the contract checks it against your commitment."],
      ["Settle", "The step where one price is worked out and everyone's tokens and refunds are fixed."],
      ["Open", "The moment trading starts in the pool."],
      ["Deposit tier", "One of a few standard deposit sizes. It shows the most you could be buying, not the exact amount."],
      ["Raise cap", "The most money a launch will accept."],
      ["Uniform price", "One price paid by every accepted buyer."],
      ["Pro rata", "Scaled back by the same share for everyone."],
      ["Refund", "The part of your deposit that was not used. You withdraw it yourself."],
      ["Recovery kit", "A file with your amount and secret value. You need it to reveal."],
      ["Liquidity pool", "The pot of tokens and BNB that lets people trade after launch."],
      ["LP burn", "Destroying the pool's ownership tokens so the liquidity cannot be taken out."],
      ["Front-running", "Seeing someone's order and getting your own in ahead of it."],
      ["Audit", "An outside security review of the contract code."],
      ["CAS20", "BNB Chain's Compliant Asset Standard, a token format built into the chain. It can give an issuer controls such as blocking and seizing. Ninja creates CAS20 tokens with those controls switched off for good."],
    ] },
  ],
};

export const DOCS: Doc[] = [litepaper, whitepaper, faq, glossary];
export const getDoc = (slug: string) => DOCS.find((d) => d.slug === slug);

export const HOME_FAQ = faq.blocks.flatMap((b) => ("qa" in b ? b.qa : [])).filter((_, i) => [1, 3, 5, 7, 8, 10].includes(i));

export const ROADMAP: { stage: string; state: "done" | "now" | "next" | "later"; items: string[] }[] = [
  { stage: "Prototype", state: "done", items: ["This website and its design", "The Dojo simulator and demonstration launch", "Settlement arithmetic with tests", "A verifier you can run by hand"] },
  { stage: "Contracts", state: "done", items: ["Commit, reveal, settlement and refund contracts, written and tested", "Code and commitment format published", "Wallet connection and live launch pages built", "Guarded limit set at 10 BNB per launch"] },
  { stage: "Guarded mainnet", state: "now", items: ["Factory deployed on BNB Smart Chain", "A hard cap of 10 BNB per launch", "Real launches listed on Explore", "CAS20 launches, with tokens created with no admin"] },
  { stage: "Audit", state: "next", items: ["Independent security audit", "Fix what it finds", "Publish the full report"] },
  { stage: "Verification", state: "later", items: ["Contract source verified on BscScan", "A verifier that reads from the chain"] },
  { stage: "Beyond", state: "later", items: ["Flap and Four.meme routes, if approved", "Research into encrypted bids with no reveal step"] },
];
