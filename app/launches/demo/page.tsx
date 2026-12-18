import Link from "next/link";
import { Instrument } from "@/components/Instrument";

export const metadata = { title: "Demonstration launch" };

export default function Demo() {
  return (
    <div className="wrap page page-narrow">
      <Link href="/launches" className="back">Explore launches</Link>
      <h1>Demonstration launch</h1>
      <p className="lede">Take one amount from hidden to settled. Switch phases yourself; a live launch would move on a clock.</p>
      <Instrument />
    </div>
  );
}
