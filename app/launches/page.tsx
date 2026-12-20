import Image from "next/image";
import Link from "next/link";
import { LiveLaunches, TestBanner } from "@/components/Live";
import { LIVE } from "@/lib/chain";
import plinths from "@/public/images/mechanism/plinths.webp";

export const metadata = { title: "Explore launches" };

export default function Launches() {
  return (
    <div className="wrap page">
      <h1>Explore launches</h1>
      {LIVE ? (
        <>
          <TestBanner />
          <LiveLaunches />
          <div className="btn-row">
            <Link href="/create" className="btn">Create a launch</Link>
            <Link href="/launches/demo" className="btn btn-ghost">Try a demonstration launch</Link>
          </div>
        </>
      ) : (
        <div className="empty">
          <Image src={plinths} alt="Five empty display plinths" preload sizes="(min-width: 1440px) 1300px, 100vw" />
          <div>
            <h2>Nothing has launched yet</h2>
            <p>
              Launches will appear here straight from the contracts, with their phase, deadlines and rules. The contracts are written and
              tested but not deployed, so this list is empty. We do not fill it with samples.
            </p>
            <div className="btn-row">
              <Link href="/launches/demo" className="btn">Try a demonstration launch</Link>
              <Link href="/create" className="btn btn-ghost">Draft your own</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
