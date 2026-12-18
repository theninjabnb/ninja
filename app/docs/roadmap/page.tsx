import { DocShell, Roadmap } from "@/components/Docs";

export const metadata = { title: "Roadmap" };

export default function Page() {
  return (
    <DocShell slug="roadmap" title="Roadmap" kind="Plan">
      <p className="lede">The order of work. There are no dates: each stage starts when the one before it is finished and checked.</p>
      <Roadmap />
      <p className="note">This is a plan, not a promise. Stages can change as the contracts are written and reviewed.</p>
    </DocShell>
  );
}
