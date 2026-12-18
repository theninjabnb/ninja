import Link from "next/link";
import { KitCheck } from "@/components/KitCheck";

export const metadata = { title: "Portfolio" };

export default function Portfolio() {
  return (
    <div className="wrap page">
      <h1>Portfolio</h1>
      <div className="cols">
        <div>
          <h2>No commitments to show</h2>
          <p>
            When launches are live, connect a wallet to see what needs you first: reveal deadlines, then tokens to claim and deposits to
            withdraw. Wallet connection is not built yet because there is nothing to connect to.
          </p>
          <Link href="/launches/demo" className="btn">Try a demonstration launch</Link>
        </div>
        <div className="panel">
          <h2>Check a recovery kit</h2>
          <p>Make sure a saved kit still opens before its reveal window does.</p>
          <KitCheck />
        </div>
      </div>
    </div>
  );
}
