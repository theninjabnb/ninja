import Link from "next/link";
import { KitCheck } from "@/components/KitCheck";
import { LiveLaunches } from "@/components/Live";
import { LIVE } from "@/lib/chain";

export const metadata = { title: "Portfolio" };

export default function Portfolio() {
  return (
    <div className="wrap page">
      <h1>Portfolio</h1>
      <div className="cols">
        <div>
          {LIVE ? (
            <>
              <h2>Your commitments</h2>
              <p>Every launch this wallet has committed to. Open one to reveal, claim or withdraw.</p>
              <LiveLaunches mine />
            </>
          ) : (
            <>
              <h2>No commitments to show</h2>
              <p>
                When launches are live, connect a wallet here to see what needs you first: reveal deadlines, then tokens to claim and deposits
                to withdraw. Nothing is deployed yet, so there is nothing to connect to.
              </p>
              <Link href="/launches/demo" className="btn">Try a demonstration launch</Link>
            </>
          )}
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
