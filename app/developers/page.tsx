import Link from "next/link";
import { Rows } from "@/components/Sections";
import { MAINNET_CAS20_FACTORY, MAINNET_FACTORY } from "@/lib/site";

export const metadata = { title: "Developers" };

const CODE = `accepted = min(demand, cap)
price    = accepted / saleTokens

// per buyer, rounded down
spend    = intent * accepted / demand
tokens   = spend * saleTokens / accepted
refund   = deposit - spend`;

export default function Developers() {
  return (
    <div className="wrap page">
      <h1>Developers</h1>
      <p className="lede">The contracts are deployed on BNB Smart Chain and the code is public.</p>
      <section className="cols">
        <h2>Reference settlement</h2>
        <div className="prose">
          <pre><code>{CODE}</code></pre>
          <p>
            Amounts use 18 decimals and integer division. Spend is rounded down and the difference goes to the refund. Token amounts are rounded down too, so a few indivisible units can stay unsold. A wallet that does not
            reveal buys nothing and gets its deposit back less the launch&rsquo;s no-reveal fee. <Link href="/verify">Run it on your own numbers</Link>.
          </p>
        </div>
      </section>
      <section className="cols">
        <h2>Interfaces</h2>
        <Rows
          variant="stack"
          items={[
            ["Contracts", "NinjaFactory, NinjaLaunch and NinjaToken, in the contracts folder of the repository"],
            ["Tests", "20 unit and fuzz tests, plus 2 that open a pool on a copy of BNB Smart Chain using the real PancakeSwap contracts"],
            ["Contract ABI", "lib/abi.ts, generated from the compiled contracts"],
            ["Commitment encoding", "keccak256(abi.encode(chainId, launch, buyer, amount, salt))"],
            ["Amount rule", "A revealed amount must be between half of the deposit and all of it"],
            ["Pool", "PancakeSwap V2. Tokens and wrapped BNB are sent to the pair and minted to a dead address"],
            ["Mainnet factory", MAINNET_FACTORY],
            ["Mainnet CAS20 factory", MAINNET_CAS20_FACTORY],
            ["CAS20 tokens", "Created through BNB Chain's CAS20 factory with no admin, no roles and a supply cap equal to the supply"],
            ["Source verification", "Exact match on Sourcify"],
            ["Testnet deployment", "None"],
            ["Public API or SDK", "Not planned yet"],
          ]}
        />
      </section>
    </div>
  );
}
