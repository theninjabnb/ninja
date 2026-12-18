import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="wrap page lost">
      <p className="lost-n num" aria-hidden="true">404</p>
      <h1>This page slipped away.</h1>
      <p className="lede">The address may be wrong, or the page may have moved. Nothing is lost: pick a way back.</p>
      <div className="btn-row">
        <Link href="/" className="btn">Go to the home page</Link>
        <Link href="/docs" className="btn btn-ghost">Read the documents</Link>
      </div>
    </div>
  );
}
