import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { erc20Abi, isAddress, type Address } from "viem";
import { LiveLaunch, TestBanner } from "@/components/Live";
import { factoryAbi, launchAbi } from "@/lib/abi";
import { FACTORY, publicClient } from "@/lib/chain";
import { imageUrl } from "@/lib/profile";

/** Name, symbol and picture for link previews. A launch's name and symbol never change, so this is safe to keep. */
async function preview(address: Address) {
  "use cache";
  if (!FACTORY || !publicClient) return null;
  try {
    if (!(await publicClient.readContract({ address: FACTORY, abi: factoryAbi, functionName: "isLaunch", args: [address] }))) return null;
    const token = await publicClient.readContract({ address, abi: launchAbi, functionName: "token" });
    const [name, symbol] = await Promise.all([
      publicClient.readContract({ address: token, abi: erc20Abi, functionName: "name" }),
      publicClient.readContract({ address: token, abi: erc20Abi, functionName: "symbol" }),
    ]);
    const image = await fetch(imageUrl(address), { method: "HEAD" }).then((r) => r.ok, () => false);
    return { name, symbol, image: image ? imageUrl(address) : null };
  } catch {
    return null;
  }
}

export async function generateMetadata({ searchParams }: PageProps<"/launch">): Promise<Metadata> {
  const a = (await searchParams).a;
  const p = typeof a === "string" && isAddress(a) ? await preview(a) : null;
  if (!p) return { title: "Launch" };
  const title = `${p.name} (${p.symbol})`;
  const description = `${p.name} is launching on Ninja with hidden bids and one price for everyone. The contracts are not audited.`;
  return {
    title,
    description,
    openGraph: { title: `${title} on Ninja`, description, ...(p.image ? { images: [{ url: p.image, width: 512, height: 512, alt: `${p.name} token image` }] } : {}) },
    twitter: { card: "summary", title: `${title} on Ninja`, description, ...(p.image ? { images: [p.image] } : {}) },
  };
}

// The preview above depends on the address in the link, so this page is rendered when it is asked for.
const Connection = async () => {
  await connection();
  return null;
};

export default function Launch() {
  return (
    <div className="wrap page">
      <Suspense fallback={null}>
        <Connection />
      </Suspense>
      <p className="small"><Link href="/launches">All launches</Link></p>
      <h1>Launch</h1>
      <TestBanner />
      <Suspense fallback={<p className="muted">Reading the launch from the chain</p>}>
        <LiveLaunch />
      </Suspense>
    </div>
  );
}
