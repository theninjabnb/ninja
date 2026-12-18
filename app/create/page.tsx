import Image from "next/image";
import { Wizard } from "@/components/Wizard";
import configure from "@/public/images/mechanism/configure.webp";

export const metadata = { title: "Create a launch" };

export default function Create() {
  return (
    <div className="wrap page">
      <div className="page-top">
        <div>
          <h1>Create a launch</h1>
          <p className="lede">Set every rule once, see what it means, and keep a draft. Publishing opens when the contracts are deployed.</p>
        </div>
        <Image className="desk-only" src={configure} alt="Precisely stacked square plates in ceramic, yellow and clear acrylic" preload sizes="(min-width: 901px) 420px, 100vw" />
      </div>
      <Wizard />
    </div>
  );
}
