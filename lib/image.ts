// Token images. They are not stored on chain: the site keeps one image per launch in Vercel file storage.
// Only the launch's creator can set it, proven by a wallet signature, and it can be set once.
import type { Address, WalletClient } from "viem";
import { CHAIN } from "./chain";
import { IMAGE_STORE } from "./site";

export const IMAGE_MAX_BYTES = 400_000;
const SIDE = 512;

/** Where a launch's image is kept in the store. */
export const imagePath = (chainId: number, launch: string) => `tokens/${chainId}/${launch.toLowerCase()}`;
export const imageUrl = (launch: string) => (CHAIN ? `${IMAGE_STORE}/${imagePath(CHAIN.id, launch)}` : "");

/** The text a creator signs. It names the launch and the exact image, so a signature cannot be reused for anything else. */
export const imageMessage = (chainId: number, launch: string, sha256: string) =>
  `Ninja: set the token image\nChain: ${chainId}\nLaunch: ${launch.toLowerCase()}\nImage SHA-256: ${sha256}`;

export async function sha256Hex(data: ArrayBuffer): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", data))].map((b) => b.toString(16).padStart(2, "0")).join("");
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
    const out = (await make("image/webp", q)) ?? (await make("image/jpeg", q));
    if (out && out.type !== "image/png" && out.size <= IMAGE_MAX_BYTES) return out;
    if (out && out.type === "image/png") {
      const jpeg = await make("image/jpeg", q);
      if (jpeg && jpeg.size <= IMAGE_MAX_BYTES) return jpeg;
    }
  }
  throw new Error("That picture is too detailed to shrink enough. Try a simpler one.");
}

/** Browser only. Asks the wallet to sign for the image, then sends it. Costs no gas. */
export async function uploadImage(launch: Address, image: Blob, s: WalletClient): Promise<void> {
  if (!CHAIN || !s.account) throw new Error("Connect a wallet first.");
  const message = imageMessage(CHAIN.id, launch, await sha256Hex(await image.arrayBuffer()));
  const signature = await s.signMessage({ account: s.account, message });
  const body = new FormData();
  body.set("launch", launch);
  body.set("signature", signature);
  body.set("image", image);
  // The site may read from a node that has not seen a brand-new launch yet, so give it a few tries.
  let res = await fetch("/api/token-image", { method: "POST", body });
  for (let i = 0; i < 3 && (res.status === 404 || res.status === 502); i++) {
    await new Promise((r) => setTimeout(r, 4000));
    res = await fetch("/api/token-image", { method: "POST", body });
  }
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "The image could not be saved. Try again.");
}
