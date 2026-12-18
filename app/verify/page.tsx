import { Verifier } from "@/components/Verifier";

export const metadata = { title: "Verify a settlement" };

export default function Verify() {
  return (
    <div className="wrap page">
      <h1>Verify a settlement</h1>
      <p className="lede">
        One line per public reveal. The calculation runs in your browser with whole-number arithmetic. Once contracts exist, this page will
        read reveals from the chain instead.
      </p>
      <Verifier />
    </div>
  );
}
