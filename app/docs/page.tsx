import Link from "next/link";
import { DOCS } from "@/lib/docs";

export const metadata = { title: "Documents" };

const MORE = [
  { href: "/docs/roadmap", title: "Roadmap", kind: "Plan", summary: "What is built, what comes next, and in what order." },
  { href: "/security", title: "Security and status", kind: "Live status", summary: "What exists today and the limits you should know." },
  { href: "/developers", title: "Developers", kind: "Reference", summary: "The settlement arithmetic and the state of the interfaces." },
  { href: "/how-it-works", title: "The Dojo", kind: "Simulator", summary: "Run a practice launch and watch each step." },
];

export default function Docs() {
  return (
    <div className="wrap page">
      <h1>Documents</h1>
      <p className="lede">Everything written about Ninja, from a one-page summary to the full design. Start with the litepaper.</p>
      <ul className="doc-grid">
        {[...DOCS.map((d) => ({ href: `/docs/${d.slug}`, title: d.title, kind: d.kind, summary: d.summary })), ...MORE].map((d, i) => (
          <li key={d.href}>
            <Link href={d.href}>
              <span className="num">{String(i + 1).padStart(2, "0")}</span>
              <strong>{d.title}</strong>
              <span>{d.summary}</span>
              <em>{d.kind}</em>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
