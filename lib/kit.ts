// Local recovery kit for the demonstration launch. Runs entirely in the browser and sends nothing.
// The hash layout is a stand-in: the contracts will define the real commitment encoding.

export type Kit = { kind: "ninja-demo-kit"; version: 1; tier: string; amount: string; salt: string; commitment: string };

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");

async function digest(tier: string, amount: string, salt: string) {
  const data = new TextEncoder().encode(`ninja-demo|${tier}|${amount}|${salt}`);
  return `0x${hex(new Uint8Array(await crypto.subtle.digest("SHA-256", data)))}`;
}

export async function createKit(tier: string, amount: string): Promise<Kit> {
  const salt = `0x${hex(crypto.getRandomValues(new Uint8Array(32)))}`;
  return { kind: "ninja-demo-kit", version: 1, tier, amount, salt, commitment: await digest(tier, amount, salt) };
}

/** Parse a kit file and check that its contents still hash to its commitment. */
export async function readKit(text: string): Promise<{ kit: Kit; valid: boolean } | null> {
  try {
    const k = JSON.parse(text) as Kit;
    if (k?.kind !== "ninja-demo-kit" || [k.tier, k.amount, k.salt, k.commitment].some((v) => typeof v !== "string")) return null;
    return { kit: k, valid: (await digest(k.tier, k.amount, k.salt)) === k.commitment };
  } catch {
    return null;
  }
}

export function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
