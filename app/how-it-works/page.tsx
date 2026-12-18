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
            That price is only the start. Once the pool opens, anyone can trade and the price can move in either direction. The contracts are
            not written yet; exact rounding, fees and limits will be <Link href="/developers">published with them</Link>.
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
