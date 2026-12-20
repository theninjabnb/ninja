"use client";

import { useState } from "react";
import { readChainKit, readKit } from "@/lib/kit";

export function KitCheck() {
  const [out, setOut] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="stack">
      <label className="field">
        Recovery kit file
        <input
          type="file"
          accept="application/json,.json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return setOut(null);
            const text = await f.text();
            const real = readChainKit(text);
            if (real) return setOut(real.valid ? { ok: true, text: "This kit is intact. Its amount and secret match its commitment." } : { ok: false, text: "This kit has been changed or damaged. Its amount and salt no longer match the commitment." });
            const r = await readKit(text);
            setOut(
              !r
                ? { ok: false, text: "This file is not a Ninja recovery kit." }
                : r.valid
                  ? { ok: true, text: `This kit is intact. It hides ${r.kit.amount} BNB behind a ${r.kit.tier} BNB deposit.` }
                  : { ok: false, text: "This kit has been changed or damaged. Its amount and salt no longer match the commitment." },
            );
          }}
        />
      </label>
      {out && <p className="note" data-ok={out.ok} role="status">{out.text}</p>}
      <p className="small muted">The file is read in your browser and never uploaded. Anyone holding a kit can see your hidden amount, so keep it private.</p>
    </div>
  );
}
