import Link from "next/link";
import { Lab } from "@/components/Lab";
import { Privacy } from "@/components/Privacy";
import { Limits } from "@/components/Sections";

export const metadata = { title: "How it works" };

export default function HowItWorks() {
  return (
    <div className="wrap page">
      <h1>How a Ninja launch works</h1>
      <p className="lede">Buyers commit during a fixed window, reveal afterwards, and the contract settles everyone at one price.</p>
      <Lab />
      <section className="cols">
        <h2>How the price is set</h2>
        <div className="prose">
          <p>
            Each launch fixes a raise cap and a number of tokens for sale before commitments open. After reveals, the accepted raise is the
            smaller of total demand and the cap.
          </p>
          <p className="formula">price = min(demand, cap) ÷ tokens for sale</p>
          <p>
            If demand is above the cap, every buyer&rsquo;s spend is scaled back by the same ratio and the rest is refundable. Accepted funds
            go into the liquidity pool with a fixed share of tokens, so the pool opens at the price buyers paid.
          </p>
          <p>
            That price is only the start. Once the pool opens, anyone can trade and the price can move in either direction. The exact
            rounding, fees and limits are on the <Link href="/developers">developers page</Link>.
          </p>
        </div>
      </section>
      <section className="cols" id="cas20">
        <h2>Standard or CAS20 token</h2>
        <div className="prose">
          <p>When you create a launch you choose what kind of token it makes. Bidding, revealing, settling and claiming work exactly the same for both.</p>
          <p>A standard token is an ordinary fixed-supply token with no owner, no minting and no transfer fee.</p>
          <p>A CAS20 token uses BNB Chain&rsquo;s Compliant Asset Standard, a token format built into the chain. It is made by the chain&rsquo;s own CAS20 factory, not by a contract Ninja wrote. Ninja creates it with no admin, mints the whole supply to the launch and caps the supply at that amount, so nobody can mint more, pause it, block a wallet or seize a balance.</p>
          <p>CAS20 can give an issuer controls such as allowlists, blocking and seizing. Ninja launches switch all of those off for good. A CAS20 token launched here carries no compliance checks and is not a regulated asset.</p>
          <p>
            Launches with a CAS20 token are marked CAS20 on the <Link href="/launches">Explore page</Link> and on their own page.
          </p>
        </div>
      </section>
      <section className="cols">
        <h2>What stays hidden. What becomes public.</h2>
        <Privacy />
      </section>
      <section className="cols">
        <h2>What this does not solve</h2>
        <Limits />
      </section>
    </div>
  );
}
