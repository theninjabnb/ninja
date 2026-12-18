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

export const UPDATED = "19 December 2026";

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
      "Commit. You lock a deposit and send a hidden amount. Nobody can see how much you want to buy.",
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
    { p: "Ninja is a working prototype of the website and the settlement arithmetic. The smart contracts are not written, nothing is deployed and nothing has been audited. This paper describes a launch method. It does not describe or offer a Ninja token." },
    { note: "Want the detail? Read the whitepaper. Want to see it happen? Open the Dojo on the How it works page." },
  ],
};

const whitepaper: Doc = {
  slug: "whitepaper",
  title: "Whitepaper",
  kind: "Draft 0.1",
  summary: "The full design: rules, arithmetic, privacy, limits and what is still undecided.",
  blocks: [
    { note: "This is a working draft. It describes a design that is not built yet. Numbers marked as undecided will change, and nothing here is an offer to sell anything." },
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
    { p: "Before a launch, the creator fixes the token supply, the number of tokens for sale, the tokens set aside for liquidity, the raise cap, the deposit tiers, and the length of the commitment and reveal windows. These lock when commitments open." },
    { rows: [
      ["Commit", "A buyer picks a deposit tier and locks that deposit together with a commitment: a hash of their amount and a secret random value. The deposit and the hash are public. The amount is not."],
      ["Reveal", "After the commitment window closes, each buyer publishes their amount and secret value. The contract checks them against the stored hash. A buyer who does not reveal buys nothing."],
      ["Settle", "The contract adds up the revealed amounts, works out the accepted raise and the price, and records each buyer's tokens and refund."],
      ["Open", "Accepted funds and the liquidity tokens form the pool at the settlement price. Buyers claim tokens and withdraw refunds. Normal trading begins."],
    ] },
    { h: "5. Settlement rules" },
    { p: "Settlement uses whole-number arithmetic with 18 decimal places. Division rounds down." },
    { code: "accepted = min(demand, cap)\nprice    = accepted / saleTokens\n\n// for each buyer\nspend    = intent * accepted / demand\ntokens   = spend * saleTokens / accepted\nrefund   = deposit - spend" },
    { p: "Rounding always favours the refund: anything lost when a buyer's spend is rounded down stays in that buyer's refund. Token amounts are rounded down too, so a few indivisible units of the sale can remain unsold. A buyer who never reveals has an intent of zero and gets the whole deposit back." },
    { h: "6. A worked example" },
    { p: "Five buyers reveal 0.30, 0.80, 1.60, 0.45 and 1.00 BNB. A sixth does not reveal. The raise cap is 3 BNB and 300,000,000 tokens are for sale." },
    { rows: [
      ["Revealed demand", "4.15 BNB"],
      ["Accepted raise", "3.00 BNB, the cap"],
      ["Share of each bid filled", "72.28%"],
      ["Price", "0.00000001 BNB per token"],
      ["Buyer who asked for 1.60 BNB", "Spends 1.156626 BNB, receives 115,662,650 tokens, gets 0.843373 BNB back from a 2 BNB deposit"],
      ["Buyer who did not reveal", "Receives no tokens and gets the full deposit back"],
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
    { p: "A deposit must be at least as large as the hidden amount, or a buyer could bid without being able to pay. If each buyer deposited exactly their amount, the deposit would reveal the bid. Ninja therefore uses a small set of standard tiers. A tier shows the most a buyer could be bidding, not the amount. This is a deliberate trade: a ceiling leaks, the exact size does not." },
    { h: "9. Liquidity at opening" },
    { p: "The planned design places the accepted funds and a fixed number of tokens into a standard V2 pool, in the proportion that makes the opening price equal to the settlement price. The pool tokens are then burned so the liquidity cannot be withdrawn. This part is planned and not built." },
    { h: "10. Safety rules for the contracts" },
    { ul: [
      "No administrator can withdraw buyer funds. Deposits leave only as accepted purchases or refunds.",
      "Launch rules lock when commitments open.",
      "A hard cap on funds per launch stays in force until an independent audit is finished.",
      "No upgradeable proxies. Changing the code means deploying and reviewing a new contract.",
    ] },
    { h: "11. Known limits" },
    { ul: [
      "Wallet limits are not person limits. Someone with many wallets can exceed a per-wallet limit.",
      "Addresses, deposits and timing are public throughout.",
      "A deposit tier reveals an upper bound on the bid.",
      "When demand exceeds the cap, everyone is scaled back equally. This rewards bidding high, so large bidders can crowd a launch.",
      "After the pool opens, the price moves freely and automated traders can trade like anyone else.",
      "A launch may limit total deposits. Once that limit is reached, later commitments are not admitted.",
    ] },
    { h: "12. Where Ninja can run" },
    { rows: [
      ["Standalone", "Ninja's own launch contracts. In development."],
      ["Flap", "A possible route through Flap's launch infrastructure. It would need Flap's audit and approval."],
      ["Four.meme OpenFour", "Under investigation."],
      ["Encrypted bids", "Zama's encrypted computation could one day hide bids without a reveal step. This is research only."],
    ] },
    { p: "None of these projects has endorsed or partnered with Ninja." },
    { h: "13. Not decided yet" },
    { ul: [
      "Fees: who pays, how much, and where they go.",
      "The size of the per-launch cap during the guarded period.",
      "The final list of deposit tiers.",
      "The exact commitment format. The demonstration uses a stand-in.",
      "What happens to tokens left unsold by rounding or by low demand.",
    ] },
    { h: "14. Status" },
    { p: "The website, the simulator and the settlement arithmetic exist. The contracts are not written. Nothing is deployed on any network and nothing has been audited. See the roadmap for the order of work." },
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
      ["Can I use it today?", "No. The website and the simulator work, but the smart contracts are not written and nothing is deployed. You can try the demonstration launch, which uses no real money."],
      ["Why are amounts hidden?", "So nobody can see a large order coming and jump in front of it. Amounts are shown only after the window closes, when it is too late to react."],
      ["Is my wallet hidden?", "No. Your wallet address, your deposit and the time you joined are public. Only the amount you want to buy is hidden, and only until the reveal."],
      ["What is the deposit for?", "It proves you can pay for your hidden amount. You choose a standard size that is at least as large as what you want to spend. Whatever is not used comes back to you."],
      ["What if I forget to reveal?", "You buy nothing and you can withdraw your full deposit. That is why the site asks you to save a recovery kit when you commit."],
      ["What is a recovery kit?", "A small file holding your amount and a secret value. You need it to reveal. Keep it private: anyone who has it can see your hidden amount."],
      ["What happens if too many people want to buy?", "Everyone is scaled back by the same share. If the launch can accept 72% of what was asked for, every buyer gets 72% of their request and a refund for the rest."],
      ["Does Ninja stop bots?", "It removes the advantage of being fast during the launch. It does not stop bots from trading after the pool opens, and it does not stop one person from using several wallets."],
      ["Will the price go up after launch?", "Nobody can know. Ninja only sets a fair starting price. After opening, the market decides and the price can fall as well as rise."],
      ["Is there a Ninja token?", "These documents describe a launch method. They do not describe or offer a Ninja token."],
      ["Has it been audited?", "No. There is nothing to audit yet. An independent audit is planned before any launch with real funds."],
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
    ] },
  ],
};

export const DOCS: Doc[] = [litepaper, whitepaper, faq, glossary];
export const getDoc = (slug: string) => DOCS.find((d) => d.slug === slug);

export const HOME_FAQ = faq.blocks.flatMap((b) => ("qa" in b ? b.qa : [])).filter((_, i) => [1, 3, 5, 7, 8, 10].includes(i));

export const ROADMAP: { stage: string; state: "now" | "next" | "later"; items: string[] }[] = [
  { stage: "Prototype", state: "now", items: ["This website and its design", "The Dojo simulator and demonstration launch", "Settlement arithmetic with tests", "A verifier you can run by hand"] },
  { stage: "Contracts", state: "next", items: ["Write the commit, reveal, settlement and refund contracts", "Publish the code and the final commitment format", "Decide fees and the guarded cap"] },
  { stage: "Testnet", state: "later", items: ["Deploy to BNB Chain testnet", "Public practice launches with test funds", "Wallet connection and a verifier that reads from the chain"] },
  { stage: "Audit", state: "later", items: ["Independent security audit", "Fix what it finds", "Publish the full report"] },
  { stage: "Guarded mainnet", state: "later", items: ["Launch on BNB Smart Chain in standalone mode", "A hard cap on funds per launch", "Real launches listed on Explore"] },
  { stage: "Beyond", state: "later", items: ["Flap and Four.meme routes, if approved", "Research into encrypted bids with no reveal step"] },
];
