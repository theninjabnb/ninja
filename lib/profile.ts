// Token profiles: a picture, a description and links. None of it is on chain: the site keeps it in Vercel file storage.
// Only the launch's creator can set it, proven by a wallet signature. The picture can be set once; the text can be edited.
import type { Address, WalletClient } from "viem";
import { CHAIN } from "./chain";
import { IMAGE_STORE } from "./site";

export const IMAGE_MAX_BYTES = 400_000;
/** How long a signature stays usable, in seconds. */
export const SIGNATURE_WINDOW = 600;
const SIDE = 512;

export type Details = { description: string; website: string; x: string; telegram: string };
export const NO_DETAILS: Details = { description: "", website: "", x: "", telegram: "" };

/** Where a launch's files are kept in the store. */
export const imagePath = (chainId: number, launch: string) => `tokens/${chainId}/${launch.toLowerCase()}`;
export const detailsPath = (chainId: number, launch: string) => `${imagePath(chainId, launch)}.json`;
export const imageUrl = (launch: string) => (CHAIN ? `${IMAGE_STORE}/${imagePath(CHAIN.id, launch)}` : "");

/** Trims every field and keeps only the known ones, in a fixed order, so both sides hash the same text. */
export const cleanDetails = (d: Partial<Details> | null | undefined): Details => ({
  description: String(d?.description ?? "").trim(),
  website: String(d?.website ?? "").trim(),
  x: String(d?.x ?? "").trim(),
  telegram: String(d?.telegram ?? "").trim(),
});
export const hasDetails = (d: Details) => Object.values(d).some(Boolean);

const link = (v: string, hosts?: string[]) => {
  if (!v) return true;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && v.length <= 200 && !/\s/.test(v) && (!hosts || hosts.includes(u.hostname.replace(/^www\./, "")));
  } catch {
    return false;
  }
};
/** One message per field that is wrong. Empty when everything is acceptable. */
export function detailErrors(d: Details): Partial<Record<keyof Details, string>> {
  const e: Partial<Record<keyof Details, string>> = {};
  if (d.description.length > 500) e.description = "Use at most 500 characters";
  if (!link(d.website)) e.website = "Start with https://";
  if (!link(d.x, ["x.com", "twitter.com"])) e.x = "Use a link that starts with https://x.com/";
  if (!link(d.telegram, ["t.me"])) e.telegram = "Use a link that starts with https://t.me/";
  return e;
}

/** The text a creator signs. It names the launch, the exact picture and text, and the time, so it cannot be reused for anything else. */
export const profileMessage = (chainId: number, launch: string, imageHash: string, detailsHash: string, time: number) =>
  `Ninja: set the token profile\nChain: ${chainId}\nLaunch: ${launch.toLowerCase()}\nImage SHA-256: ${imageHash}\nDetails SHA-256: ${detailsHash}\nTime: ${time}`;

export async function sha256Hex(data: ArrayBuffer | string): Promise<string> {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** PNG, JPEG or WebP, judged by the file's first bytes. Anything else (including SVG) is refused. */
export function sniffImage(b: Uint8Array): "image/png" | "image/jpeg" | "image/webp" | null {
  const at = (i: number, ...v: number[]) => v.every((x, j) => b[i + j] === x);
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}

/** Browser only. Crops the picture to a centred square and shrinks it to 512 pixels. */
export async function prepareImage(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("That file could not be read as an image. Use a PNG, JPEG or WebP picture.");
  }
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  canvas.getContext("2d")!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  const make = (type: string, q: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q));
  // WebP where the browser can write it, otherwise JPEG. Lower the quality until it fits.
  for (const q of [0.9, 0.75, 0.6]) {
    let out = await make("image/webp", q);
    if (!out || out.type !== "image/webp") out = await make("image/jpeg", q);
    if (out && out.size <= IMAGE_MAX_BYTES) return out;
  }
  throw new Error("That picture is too detailed to shrink enough. Try a simpler one.");
}

/** Browser only. Reads a launch's description and links. Null when it has none. */
export async function readDetails(launch: string): Promise<Details | null> {
  if (!CHAIN) return null;
  const res = await fetch(`${IMAGE_STORE}/${detailsPath(CHAIN.id, launch)}`, { cache: "no-store" }).catch(() => null);
  if (!res?.ok) return null;
  const d = cleanDetails((await res.json().catch(() => null)) as Partial<Details> | null);
  return hasDetails(d) && !Object.keys(detailErrors(d)).length ? d : null;
}

/** Browser only. Asks the wallet for one signature covering the picture and the text, then sends them. Costs no gas. */
export async function saveProfile(launch: Address, s: WalletClient, image: Blob | null, details: Details | null): Promise<void> {
  if (!CHAIN || !s.account) throw new Error("Connect a wallet first.");
  if (!image && !details) return;
  const json = details ? JSON.stringify(cleanDetails(details)) : "";
  const time = Math.floor(Date.now() / 1000);
  const message = profileMessage(CHAIN.id, launch, image ? await sha256Hex(await image.arrayBuffer()) : "none", details ? await sha256Hex(json) : "none", time);
  const signature = await s.signMessage({ account: s.account, message });
  const body = new FormData();
  body.set("launch", launch);
  body.set("signature", signature);
  body.set("time", String(time));
  if (image) body.set("image", image);
  if (details) body.set("details", json);
  // The site may read from a node that has not seen a brand-new launch yet, so give it a few tries.
  let res = await fetch("/api/token-profile", { method: "POST", body });
  for (let i = 0; i < 3 && (res.status === 404 || res.status === 502); i++) {
    await new Promise((r) => setTimeout(r, 4000));
    res = await fetch("/api/token-profile", { method: "POST", body });
  }
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "The profile could not be saved. Try again.");
}
