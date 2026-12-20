// Saves a launch's token image. Only the launch's creator can do it, and only once.
import { put } from "@vercel/blob";
import { isAddress, isHex } from "viem";
import { factoryAbi, launchAbi } from "@/lib/abi";
import { CHAIN, FACTORY, publicClient } from "@/lib/chain";
import { IMAGE_MAX_BYTES, imageMessage, imagePath, sha256Hex, sniffImage } from "@/lib/image";

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  if (!CHAIN || !FACTORY || !publicClient || !process.env.BLOB_READ_WRITE_TOKEN) return fail(503, "Image upload is not set up on this site.");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "The request was not understood.");
  }
  const launch = form.get("launch");
  const signature = form.get("signature");
  const image = form.get("image");
  if (typeof launch !== "string" || !isAddress(launch) || typeof signature !== "string" || !isHex(signature) || !(image instanceof Blob)) return fail(400, "The request was not understood.");
  if (image.size === 0 || image.size > IMAGE_MAX_BYTES) return fail(413, "The image is too large.");

  const bytes = await image.arrayBuffer();
  const contentType = sniffImage(new Uint8Array(bytes));
  if (!contentType) return fail(415, "Use a PNG, JPEG or WebP picture.");

  // The launch must come from the Ninja factory, and the signature must be its creator's.
  let creator: `0x${string}`;
  try {
    if (!(await publicClient.readContract({ address: FACTORY, abi: factoryAbi, functionName: "isLaunch", args: [launch] }))) return fail(404, "That is not a Ninja launch.");
    creator = await publicClient.readContract({ address: launch, abi: launchAbi, functionName: "creator" });
  } catch {
    return fail(502, "Could not read the launch from the chain. Try again.");
  }
  const message = imageMessage(CHAIN.id, launch, await sha256Hex(bytes));
  const signed = await publicClient.verifyMessage({ address: creator, message, signature }).catch(() => false);
  if (!signed) return fail(403, "Only the wallet that created this launch can set its image.");

  try {
    await put(imagePath(CHAIN.id, launch), bytes, { access: "public", contentType, addRandomSuffix: false, allowOverwrite: false, cacheControlMaxAge: 31536000 });
  } catch (e) {
    if (/already exists/i.test((e as Error)?.message ?? "")) return fail(409, "This launch already has an image. It cannot be changed.");
    return fail(502, "The image could not be saved. Try again.");
  }
  return Response.json({ ok: true });
}
