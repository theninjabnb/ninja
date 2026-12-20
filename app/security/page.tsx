import Image from "next/image";
import Link from "next/link";
import { Limits, Rows, StatusFacts } from "@/components/Sections";
import art from "@/public/images/security/enclosure.webp";

export const metadata = { title: "Security and status" };

export default function Security() {
  return (
    <div className="wrap page">
      <div className="page-top">
        <div>
          <h1>Security and build status</h1>
          <p className="lede">The contracts are deployed on BNB Smart Chain. They have not been independently audited. Only use funds you can afford to lose.</p>
        </div>
        <Image src={art} alt="A yellow core held in gimbal rings inside a clear glass case with visible fixings" preload sizes="(min-width: 901px) 420px, 100vw" />
      </div>
      <section className="cols">
        <h2>Where the build stands</h2>
        <StatusFacts />
      </section>
      <section className="cols">
        <h2>Rules the contracts follow</h2>
        <Rows
          variant="prose"
          items={[
            ["No admin withdrawal of buyer funds", "Deposits leave only as accepted purchases or refunds."],
            ["No owner and no administrator", "No contract has an owner, a pause switch or a special role."],
            ["Rules lock when a launch is published", "Nobody can change a launch, a commitment or a settlement result afterwards."],
            ["A hard limit on funds per launch", "Fixed in the factory when it is deployed. Raising it means deploying a new factory."],
            ["Liquidity cannot be withdrawn", "All accepted funds go into the pool and the pool tokens are sent to a dead address."],
            ["Creator tokens are capped and locked", "At most a fifth of the supply, released 30 days after the pool opens."],
            ["A way out if settlement stalls", "If a launch is not settled within three days of the reveal closing, anyone can cancel it so every deposit is refunded in full."],
            ["No upgradeable proxies", "Changing the code means deploying and reviewing a new contract."],
          ]}
        />
      </section>
      <section className="cols">
        <div>
          <h2>What this does not solve</h2>
          <p>Read these before you rely on a Ninja launch. You can already <Link href="/verify">check a settlement by hand</Link>.</p>
        </div>
        <Limits />
      </section>
    </div>
  );
}
