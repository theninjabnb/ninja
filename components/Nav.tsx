"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PROJECT_NAME } from "@/lib/site";
import { useAutoplay } from "@/lib/useAutoplay";
import { LangToggle } from "./LangToggle";
import { WalletButton } from "./Live";
import { LIVE } from "@/lib/chain";
import { Star } from "./Marks";
import logo from "@/public/brand/ninja.svg";
import logoOnDark from "@/public/brand/ninja-on-dark.svg";
import explore from "@/public/images/menu/explore.webp";
import create from "@/public/images/menu/create.webp";
import how from "@/public/images/menu/how.webp";
import security from "@/public/images/menu/security.webp";
import verify from "@/public/images/menu/verify.webp";
import portfolio from "@/public/images/menu/portfolio.webp";
import developers from "@/public/images/menu/developers.webp";
import docs from "@/public/images/menu/docs.webp";
import cas20 from "@/public/images/brand/exchange.webp";

const QUICK = [
  ["/launches", "Explore"],
  ["/how-it-works", "How it works"],
  ["/docs", "Docs"],
] as const;

type Item = { href: string; label: string; note: string; art: StaticImageData };
const MENU: Item[] = [
  { href: "/launches", label: "Explore", note: "Every launch, straight from the contracts.", art: explore },
  { href: "/create", label: "Create", note: "Set the rules once and see the price they give.", art: create },
  { href: "/how-it-works#cas20", label: "CAS20", note: "Launch a token in BNB Chain’s CAS20 format, created with no admin.", art: cas20 },
  { href: "/how-it-works", label: "How it works", note: "Commit, reveal, settle, open. Try it in the Dojo.", art: how },
  { href: "/security", label: "Security", note: "What is built, what is not, and the known limits.", art: security },
  { href: "/verify", label: "Verify", note: "Recompute any settlement yourself.", art: verify },
  { href: "/portfolio", label: "Portfolio", note: "Your commitments, reveals and refunds.", art: portfolio },
  { href: "/docs", label: "Docs", note: "Litepaper, whitepaper, FAQ and roadmap.", art: docs },
  { href: "/developers", label: "Developers", note: "The settlement arithmetic, line by line.", art: developers },
];

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const [active, setActive] = useState(0);
  const [origin, setOrigin] = useState({ x: "92%", y: "40px" });
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  // With no mouse on it, the open menu tours its own links.
  useAutoplay(panel, () => setActive((a) => (a + 1) % MENU.length), 2200, open);

  const show = () => {
    const r = toggle.current?.getBoundingClientRect();
    if (r) setOrigin({ x: `${r.left + r.width / 2}px`, y: `${r.top + r.height / 2}px` });
    const here = MENU.findIndex((m) => path.startsWith(m.href));
    setActive(here < 0 ? 0 : here);
    setUsed(true);
    setOpen(true);
  };
  const hide = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const links = () => Array.from(panel.current?.querySelectorAll<HTMLElement>(".menu-list a") ?? []);
    const first = setTimeout(() => links()[0]?.focus({ preventScroll: true }), 80);
    const key = (e: KeyboardEvent) => {
      const all = links();
      const at = all.indexOf(document.activeElement as HTMLElement);
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        all[(at + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length]?.focus();
      } else if (e.key === "Tab") {
        // Keep the focus inside the header and the open menu.
        const stops = Array.from(document.querySelectorAll<HTMLElement>(".site-head a, .site-head button, .menu a")).filter((el) => el.offsetParent);
        const i = stops.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          stops[stops.length - 1]?.focus();
        } else if (!e.shiftKey && i === stops.length - 1) {
          e.preventDefault();
          stops[0]?.focus();
        }
      }
    };
    addEventListener("keydown", key);
    return () => {
      clearTimeout(first);
      removeEventListener("keydown", key);
      root.style.overflow = "";
    };
  }, [open]);

  // The preview leans a little towards the pointer.
  const lean = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    e.currentTarget.style.setProperty("--px", String((e.clientX / innerWidth - 0.5) * 2));
    e.currentTarget.style.setProperty("--py", String((e.clientY / innerHeight - 0.5) * 2));
  };

  return (
    <>
      <header className="site-head" data-open={open}>
        <nav className="nav wrap" aria-label="Main">
          <Link href="/" className="mark" onClick={hide}>
            <span className="mark-art">
              <Image src={logo} alt="" width={34} height={34} unoptimized />
              <Image src={logoOnDark} alt="" width={34} height={34} unoptimized />
            </span>{" "}
            {PROJECT_NAME}
          </Link>
          <div className="nav-links">
            {QUICK.map(([href, label]) => (
              <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined} tabIndex={open ? -1 : undefined}>
                {label}
              </Link>
            ))}
          </div>
          <div className="nav-end">
            <LangToggle />
            <WalletButton />
            <Link href="/create" className="btn btn-sm" onClick={hide}>
              Create a launch
            </Link>
            <button ref={toggle} type="button" className="menu-btn" aria-expanded={open} aria-controls="site-menu" onClick={open ? hide : show}>
              <Star size={22} />
              <span>{open ? "Close" : "Menu"}</span>
            </button>
          </div>
        </nav>
      </header>

      <div
        id="site-menu"
        ref={panel}
        className="menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        data-open={open}
        inert={!open}
        style={{ "--x": origin.x, "--y": origin.y } as CSSProperties}
        onPointerMove={lean}
      >
        <div className="menu-inner wrap">
          <ol className="menu-list">
            {MENU.map((m, i) => (
              <li key={m.href} data-active={i === active} style={{ "--i": i } as CSSProperties}>
                <Link
                  href={m.href}
                  aria-current={!m.href.includes("#") && path.startsWith(m.href) ? "page" : undefined}
                  onClick={hide}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                >
                  <span className="idx num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="word">
                    <Star size={40} />
                    {m.label}
                  </span>
                  <span className="tip">{m.note}</span>
                </Link>
              </li>
            ))}
          </ol>

          <div className="menu-view" aria-hidden="true">
            {used &&
              MENU.map((m, i) => (
                <Image key={m.href} src={m.art} alt="" data-shown={i === active} sizes="(min-width: 901px) 44vw, 1px" />
              ))}
            <p key={active}>{MENU[active].note}</p>
          </div>

          <p className="menu-foot">
            <strong>Move in silence. Settle in the open.</strong>
            <span>
              {LIVE ? "" : "Development preview. Nothing is deployed. "}
              <Link href="/security" onClick={hide}>
                See status
              </Link>
            </span>
          </p>
        </div>
      </div>
    </>
  );
}
