import Image from "next/image";
import Link from "next/link";
import { Closing } from "@/components/Closing";
import { Roadmap } from "@/components/Docs";
import { Hero } from "@/components/Hero";
import { Intro } from "@/components/Intro";
import { Instrument } from "@/components/Instrument";
import { Lab } from "@/components/Lab";
import { Privacy } from "@/components/Privacy";
import { Race } from "@/components/Race";
import { Checks, Ecosystem, Rows } from "@/components/Sections";
import { Verifier } from "@/components/Verifier";
import { PhaseMark } from "@/components/Marks";
import { PHASES, type Phase } from "@/lib/demo";
import { HOME_FAQ } from "@/lib/docs";
import { STATUS } from "@/lib/site";
import privacy from "@/public/images/privacy/two-sides.webp";
import security from "@/public/images/security/enclosure.webp";
import prism from "@/public/images/brand/prism.webp";

export default function Home() {
  return (
    <>
      <Intro />
      <Hero />

      <section className="band why">
        <div className="wrap">
          <div className="split-head">
            <h2 className="xl">Why Ninja?</h2>
            <p className="lede">Because in most launches the fastest buyer wins, and the fastest buyer is a bot. Ninja makes speed worthless.</p>
          </div>
          <div className="versus">
            <div>
              <h3>A normal launch</h3>
              <ul>
                <li>The price climbs with every purchase.</li>
                <li>Bots buy first and pay the least.</li>
                <li>Everyone can see your order coming.</li>
                <li>You find out what you paid afterwards.</li>
              </ul>
            </div>
            <div>
              <h3>A Ninja launch</h3>
              <ul>
                <li>One price for everyone in the window.</li>
                <li>Being first or last makes no difference.</li>
                <li>Your amount stays hidden until it is too late to react.</li>
                <li>You can check the result yourself.</li>
              </ul>
            </div>
          </div>
          <ol className="simple">
            <li>
              <span className="num">1</span>
              <h3>Hide your amount</h3>
              <p>Lock a deposit and send your amount in a form nobody can read.</p>
            </li>
            <li>
              <span className="num">2</span>
              <h3>Everyone reveals</h3>
              <p>When the window closes, all amounts are shown together.</p>
            </li>
            <li>
              <span className="num">3</span>
              <h3>Same price for all</h3>
              <p>One price is set. You get your tokens and any unused deposit back.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="scene">
        <div className="wrap">
          <div className="split-head">
            <h2 className="xl">Remove the race from the launch.</h2>
            <p className="lede">When every buy moves the price, being early is the whole game. Ninja closes the window first, then settles everyone at once.</p>
          </div>
          <Race />
          <p className="small muted fine">
            An illustration, not a claim about every launchpad. The left side uses a simple bonding curve. A launch may also limit total
            deposits: once that limit is full, later commitments are not admitted. Among admitted buyers, order has no effect.
          </p>
        </div>
      </section>

      <section className="band band-lab">
        <div className="wrap">
          <div className="split-head">
            <h2>The Ninja Dojo</h2>
            <p className="lede">Practise a launch with six example buyers. The data is invented, the arithmetic is the real settlement model, and nothing touches a blockchain.</p>
          </div>
          <Lab />
        </div>
      </section>

      <section className="band">
        <div className="wrap privacy-grid">
          <div>
            <h2>What stays hidden. What becomes public.</h2>
            <p className="lede">Ninja hides how much you want until nobody can act on it. It does not hide your wallet.</p>
            <Image src={privacy} alt="A solid yellow crystal next to the same form in clear glass with its core visible" className="bleed-art" sizes="(min-width: 1001px) 560px, 100vw" />
          </div>
          <Privacy />
        </div>
      </section>

      <section className="band band-ice">
        <div className="wrap">
          <h2 className="xl">Everything you need to launch on equal terms.</h2>
          <div className="show">
            <Instrument />
            <div className="show-side">
              <Image src={prism} alt="" sizes="280px" />
              <div>
                <h3>Hide, save, reveal</h3>
                <p>This panel works. Hide an amount, save your recovery kit and follow it through to an allocation.</p>
                <Link href="/launches/demo">Open the demonstration launch</Link>
              </div>
              <div>
                <h3>Set the rules once</h3>
                <p>Configure supply, windows and cap, and see the resulting price before anything becomes permanent.</p>
                <Link href="/create">Draft a launch</Link>
              </div>
            </div>
          </div>
          <div className="show-verify">
            <div>
              <h3>Check the result yourself</h3>
              <p>Paste the public reveals and recompute every allocation. Edit a number and watch the price follow.</p>
              <Link href="/verify">Open the verifier</Link>
            </div>
            <Verifier compact />
          </div>
        </div>
      </section>

      <section className="proof">
        <Image src={security} alt="A yellow core held in gimbal rings inside a clear glass case with visible fixings" sizes="(min-width: 1001px) 45vw, 100vw" />
        <div>
          <h2>Don&rsquo;t take our word for it.</h2>
          <p className="lede">Every result is meant to be recomputed from public data. Here is what you can check today.</p>
          <Checks />
          <Rows items={[["Network", STATUS.network], ["Contracts", STATUS.contracts]]} />
          <Link href="/security" className="btn btn-ghost">Full status and known limits</Link>
        </div>
      </section>

      <section className="band">
        <div className="wrap stack">
          <div className="split-head">
            <h2>Launch a standard token or a CAS20 token.</h2>
            <p className="lede">Ninja supports CAS20, BNB Chain&rsquo;s Compliant Asset Standard. You pick the token type when you create a launch, and the hidden-bid sale works the same way for both.</p>
          </div>
          <Rows
            variant="stack"
            items={[
              ["Standard", "An ordinary fixed-supply token with no owner, no minting and no transfer fee."],
              ["CAS20", "A token in BNB Chain’s CAS20 format, made by the chain’s own CAS20 factory. Ninja creates it with no admin, so nobody can mint more, pause it, block a wallet or seize a balance."],
            ]}
          />
          <p className="muted">CAS20 launches on Ninja use none of the standard&rsquo;s issuer controls. They carry no compliance checks and are not regulated assets.</p>
          <div className="btn-row">
            <Link href="/create" className="btn">Create a launch</Link>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="split-head">
            <h2>Built to plug into launches that already exist.</h2>
            <p className="lede">The hidden-bid window and the settlement are one layer. Where the token launches is another.</p>
          </div>
          <Ecosystem />
        </div>
      </section>

      <section className="band band-road">
        <div className="wrap">
          <div className="split-head">
            <h2>The road from prototype to launch.</h2>
            <p className="lede">No dates, on purpose. Each stage starts when the one before it is finished and checked.</p>
          </div>
          <Roadmap />
        </div>
      </section>

      <section className="band">
        <div className="wrap cols cols-faq">
          <div>
            <h2>Questions people ask first.</h2>
            <p>Short answers here. The documents go deeper.</p>
            <div className="btn-row">
              <Link href="/docs/litepaper" className="btn">Read the litepaper</Link>
              <Link href="/docs" className="btn btn-ghost">All documents</Link>
            </div>
          </div>
          <div className="limits">
            {HOME_FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div>
          {[0, 1, 2, 3, 4, 5].flatMap((n) =>
            PHASES.map((p, i) => (
              <span key={`${n}-${p}`}>
                <PhaseMark phase={i as Phase} size={34} /> {p}
              </span>
            )),
          )}
        </div>
      </div>

      <Closing />
    </>
  );
}
