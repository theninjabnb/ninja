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
          <p className="lede">This project is in development. It has not been audited and no contract is deployed on any network.</p>
        </div>
        <Image src={art} alt="A yellow core held in gimbal rings inside a clear glass case with visible fixings" preload sizes="(min-width: 901px) 420px, 100vw" />
      </div>
      <section className="cols">
        <h2>Where the build stands</h2>
        <StatusFacts />
      </section>
      <section className="cols">
        <h2>Rules the contracts will follow</h2>
        <Rows
          variant="prose"
          items={[
            ["No admin withdrawal of buyer funds", "Deposits leave only as accepted purchases or refunds."],
            ["Rules lock when commitments open", "Nobody can change a launch, a commitment or a settlement result afterwards."],
            ["A hard cap on funds per launch", "Enforced by the contract until an independent audit is complete."],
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
