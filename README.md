# Ninja: hidden-bid fair launches on BNB Chain

Product name: Ninja (formerly "Sealed"; site copy now says "hidden" where it used to say "sealed"). The factory contract is deployed on BNB Smart Chain mainnet at `0x9e7e6a8292996973fc95a769d52b37ac52901ede` (10 BNB limit per launch). It is not audited.

## Run it

    npm install
    npm run dev

Then open http://localhost:3000

## What is here

- `app/` pages: home, launches (empty state), a demonstration launch, create (draft wizard), verify, portfolio, how it works, security, developers, docs
- `components/` interactive parts: `Race`, `Lab`, `Privacy`, `Instrument` (demonstration launch), `Wizard`, `Verifier`
- `lib/settlement.ts` BigInt reference maths (uniform price, pro rata above the cap), tested in `test/`
- `lib/kit.ts` recovery kits: a stand-in for the demonstration, and the real commitment format for live launches
- `contracts/` the smart contracts, their tests and the deploy script (see below)
- `lib/chain.ts`, `lib/wallet.ts`, `lib/launch.ts`, `components/Live.tsx` wallet connection and pages that read launches from the chain
- `lib/site.ts` project name and the build-status facts shown on the site
- `design/` artwork sources, logo candidates and social graphics

## Documents and languages

- `lib/docs.ts` holds the litepaper, whitepaper, FAQ, glossary and roadmap as plain data. They render at `/docs`.
- Pages are written once, in English. `lib/zh.ts` maps each piece of English text to Chinese, and `components/Translator.tsx` swaps the text on the page when a visitor picks 中文.
- When you change or add copy, add the matching entry to `lib/zh.ts`. Text without an entry stays in English.
- The Chinese was machine-written and has not been reviewed by a native speaker.

## Checks

    npm run lint
    npm test
    npm run build

## Deploying

Set `NEXT_PUBLIC_SITE_URL` to the site's public address (for example `https://example.com`) before building. Link previews on X, Telegram and Discord need it to find `app/opengraph-image.jpg`.

## Notes

- Styling is plain CSS in `app/globals.css`.
- Demonstration data is invented and labelled as such.
- Update `lib/site.ts` when a status fact really changes. Do not add invented metrics.

## Contracts

The contracts live in `contracts/`, a separate Hardhat 3 project, so the website's dependencies stay small.

    cd contracts
    npm install
    npm run build        # compile, and regenerate ../lib/abi.ts
    npm test             # 20 unit and fuzz tests
    npm run test:fork    # 2 tests that open a pool on a copy of BNB Smart Chain, against the real PancakeSwap contracts

- `NinjaFactory` creates launches. It has no owner. Its guarded limit, the most BNB one launch may hold, is fixed at deployment.
- `NinjaLaunch` is one launch: commit, reveal, settle, open the pool, claim. No owner, no upgrade path.
- `NinjaToken` is a fixed-supply ERC-20 with no owner, minting, fee or pause.

Rules worth knowing before you change anything:

- A revealed amount must be between half of the deposit and all of it.
- A deposit that is never revealed pays the launch's no-reveal fee (0 to 10%). The fee goes into the pool, or is destroyed if the launch fails.
- All accepted BNB goes into a PancakeSwap V2 pool whose pool tokens are sent to a dead address. The creator receives no BNB.
- Creator tokens are at most half of the tokens for sale and are locked for 30 days after opening.
- If nobody settles a launch within 3 days of the reveal closing, anyone can cancel it and every deposit is refunded in full.

**These contracts have not been independently audited.** They have had one internal review. They were deployed to mainnet before an audit, with a 10 BNB limit per launch. Only use funds you can afford to lose.

### Deploying

The mainnet factory is recorded in `contracts/deployments/bsc.json`. Each run of the deploy script creates a new, separate factory. It only runs with a key you supply yourself:

    NETWORK=bscTestnet DEPLOYER_KEY=0x... GUARDED_LIMIT_BNB=5 node scripts/deploy.mjs

It prints two values for the website. Set them where the site is hosted, then redeploy the site:

    NEXT_PUBLIC_CHAIN_ID=97
    NEXT_PUBLIC_FACTORY_ADDRESS=0x...

Without these the site stays in preview mode. The testnet PancakeSwap addresses in the script were read from a router on chain; confirm them before relying on them.

### CAS20 launches

A second factory, `NinjaCas20Factory`, makes launches whose token is a CAS20 token (BNB Chain's Compliant Asset Standard, BEP-702) instead of a `NinjaToken`. The token is created by the chain's own CAS20 factory with no admin and no roles, the whole supply is minted to the launch, and the supply cap is set to that amount, so nobody can mint, pause, block, seize or rename it. Everything else about the launch is the same; `NinjaCas20Launch.sol` is `NinjaLaunch.sol` with only the token creation changed, so keep the two in step.

These tokens use none of CAS20's compliance controls. They are not regulated assets and the site must not describe them as such.

Check a whole CAS20 launch against the real chain without a key and without spending anything:

    cd contracts && npm run simulate:cas20
    NETWORK=bscTestnet npm run simulate:cas20

Deploy the CAS20 factory (a separate contract; the standard factory is not touched):

    TOKEN=cas20 NETWORK=bscTestnet DEPLOYER_KEY=0x... GUARDED_LIMIT_BNB=5 node scripts/deploy.mjs

Then add `NEXT_PUBLIC_CAS20_FACTORY_ADDRESS=0x...` to the site's settings. Without it the site offers only the standard token.

The Solidity unit tests cover `NinjaLaunch` only. The CAS20 variant is covered by the simulation above, because a local chain does not have CAS20 built in.

### Trying it locally

    cd contracts && npx hardhat node --port 8599
    NETWORK=local RPC_URL=http://127.0.0.1:8599 node scripts/deploy.mjs

Put the printed values in `.env.local` with `NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8599`. To act without a browser wallet on the local chain only, also set `NEXT_PUBLIC_LOCAL_TEST_KEY` to Hardhat's first published test key. The site ignores that key on every real network.
