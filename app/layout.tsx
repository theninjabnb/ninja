import { IS_TEST, LIVE } from "@/lib/chain";
import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { MotionToggle } from "@/components/MotionToggle";
import { Nav } from "@/components/Nav";
import { Translator } from "@/components/Translator";
import { PROJECT_NAME } from "@/lib/site";

// Link previews need absolute image addresses. Set NEXT_PUBLIC_SITE_URL to the public address when deploying.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const DESCRIPTION =
  "A hidden-bid token launch mechanism for BNB Chain. Buyers commit privately, reveal together and receive the same initial price under rules anyone can verify.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // No fixed title here, so each page is shared under its own title.
  openGraph: { type: "website", siteName: PROJECT_NAME },
  twitter: { card: "summary_large_image" },
  title: { default: `${PROJECT_NAME}: hidden-bid token launches on BNB Chain`, template: `%s | ${PROJECT_NAME}` },
  description: DESCRIPTION,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip">Skip to content</a>
        <p className="status">
          {LIVE ? (IS_TEST ? "Test version. It runs on a test network with funds that have no value." : "The contracts have not been independently audited. Only use funds you can afford to lose.") : "Development preview. No contracts are deployed and nothing here moves funds."}{" "}
          <Link href="/security">See status</Link>
        </p>
        <Translator />
        <Nav />
        <main id="main">{children}</main>
        <footer>
          <div className="wrap">
            <div className="foot-top">
              <p>
                <strong>Move in silence. Settle in the open.</strong>
                <br />
                {PROJECT_NAME} is an independent project. Not audited. Not affiliated with BNB Chain, PancakeSwap, Flap, Four.meme or Zama.
              </p>
              <nav aria-label="Footer">
                <Link href="/launches">Explore</Link>
                <Link href="/create">Create</Link>
                <Link href="/portfolio">Portfolio</Link>
                <Link href="/how-it-works">How it works</Link>
                <Link href="/security">Security</Link>
                <Link href="/verify">Verify</Link>
                <Link href="/docs">Docs</Link>
                <Link href="/developers">Developers</Link>
              </nav>
              <MotionToggle />
            </div>
            <div className="foot-mark" aria-hidden="true">
              {PROJECT_NAME}
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
