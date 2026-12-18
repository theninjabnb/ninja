import Link from "next/link";
import { Rows } from "@/components/Sections";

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
      <p className="lede">You can test the settlement arithmetic today. The contracts and their interfaces are not written yet.</p>
      <section className="cols">
        <h2>Reference settlement</h2>
        <div className="prose">
          <pre><code>{CODE}</code></pre>
          <p>
            Amounts use 18 decimals and integer division. Spend is rounded down and the difference goes to the refund. Token amounts are rounded down too, so a few indivisible units can stay unsold. A wallet that does not
            reveal has an intent of zero, so its whole deposit is refundable. <Link href="/verify">Run it on your own numbers</Link>.
          </p>
        </div>
      </section>
      <section className="cols">
        <h2>Interfaces</h2>
        <Rows
          variant="stack"
          items={[
            ["Contract ABI", "Not available"],
            ["Testnet deployment", "None"],
            ["Commitment encoding", "Not final. The demo kit uses a stand-in SHA-256 layout."],
            ["Public API or SDK", "Not planned yet"],
          ]}
        />
      </section>
    </div>
  );
}
