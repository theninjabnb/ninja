import Link from "next/link";
import { DOCS, ROADMAP, UPDATED, type Block, type Doc } from "@/lib/docs";
import { PrintButton } from "./PrintButton";

const EXTRA = [
  { href: "/docs/roadmap", title: "Roadmap" },
  { href: "/security", title: "Security and status" },
  { href: "/developers", title: "Developers" },
];

function View({ b }: { b: Block }) {
  if ("h" in b) return <h2 id={b.h.toLowerCase().replace(/[^a-z0-9]+/g, "-")}>{b.h}</h2>;
  if ("p" in b) return <p>{b.p}</p>;
  if ("note" in b) return <p className="note">{b.note}</p>;
  if ("code" in b) return <pre><code>{b.code}</code></pre>;
  if ("ul" in b) return <ul>{b.ul.map((x) => <li key={x}>{x}</li>)}</ul>;
  if ("ol" in b) return <ol>{b.ol.map((x) => <li key={x}>{x}</li>)}</ol>;
  if ("qa" in b)
    return (
      <div className="limits">
        {b.qa.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    );
  return (
    <dl className="rows rows-prose">
      {b.rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DocShell({ slug, title, kind, children }: { slug: string; title: string; kind: string; children: React.ReactNode }) {
  return (
    <div className="wrap page doc">
      <nav className="doc-side" aria-label="Documents">
        <Link href="/docs">All documents</Link>
        {DOCS.map((d) => (
          <Link key={d.slug} href={`/docs/${d.slug}`} aria-current={d.slug === slug ? "page" : undefined}>
            {d.title}
          </Link>
        ))}
        {EXTRA.map((d) => (
          <Link key={d.href} href={d.href} aria-current={d.href.endsWith(`/${slug}`) ? "page" : undefined}>
            {d.title}
          </Link>
        ))}
      </nav>
      <article className="doc-body">
        <p className="doc-kind">
          <span>{kind}</span>
          <span>Updated {UPDATED}</span>
        </p>
        <h1>{title}</h1>
        {children}
        <div className="doc-end">
          <PrintButton />
          <Link href="/docs">All documents</Link>
        </div>
      </article>
    </div>
  );
}

export function DocPage({ doc }: { doc: Doc }) {
  const heads = doc.blocks.flatMap((b) => ("h" in b ? [b.h] : []));
  return (
    <DocShell slug={doc.slug} title={doc.title} kind={doc.kind}>
      <p className="lede">{doc.summary}</p>
      {heads.length > 6 && (
        <ol className="doc-toc">
          {heads.map((h) => (
            <li key={h}>
              <a href={`#${h.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>{h.replace(/^\d+\.\s/, "")}</a>
            </li>
          ))}
        </ol>
      )}
      {doc.blocks.map((b, i) => (
        <View key={i} b={b} />
      ))}
    </DocShell>
  );
}

const STATE = { done: "Done", now: "Here now", next: "Next", later: "After that" } as const;

export function Roadmap() {
  return (
    <ol className="roadmap">
      {ROADMAP.map((r, i) => (
        <li key={r.stage} data-state={r.state}>
          <span className="road-n num">{String(i + 1).padStart(2, "0")}</span>
          <h3>{r.stage}</h3>
          <em>{STATE[r.state]}</em>
          <ul>
            {r.items.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
