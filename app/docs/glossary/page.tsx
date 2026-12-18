import { DocPage } from "@/components/Docs";
import { getDoc } from "@/lib/docs";

const doc = getDoc("glossary")!;
export const metadata = { title: doc.title };

export default function Page() {
  return <DocPage doc={doc} />;
}
