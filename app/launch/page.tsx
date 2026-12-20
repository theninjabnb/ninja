import { Suspense } from "react";
import Link from "next/link";
import { LiveLaunch, TestBanner } from "@/components/Live";

export const metadata = { title: "Launch" };

export default function Launch() {
  return (
    <div className="wrap page">
      <p className="small"><Link href="/launches">All launches</Link></p>
      <h1>Launch</h1>
      <TestBanner />
      <Suspense fallback={<p className="muted">Reading the launch from the chain</p>}>
        <LiveLaunch />
      </Suspense>
    </div>
  );
}
