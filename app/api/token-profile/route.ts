// Saves a launch's picture, description and links. Only the launch's creator can do it.
// The picture can be set once. The description and links can be replaced.
import { put } from "@vercel/blob";
import { isAddress, isHex } from "viem";
import { factoryAbi, launchAbi } from "@/lib/abi";
import { CHAIN, FACTORY, publicClient } from "@/lib/chain";
import { IMAGE_MAX_BYTES, SIGNATURE_WINDOW, cleanDetails, detailErrors, detailsPath, imagePath, profileMessage, sha256Hex, sniffImage, type Details } from "@/lib/profile";

const fail = (status: number, error: string) => Response.json({ error }, { status });
const BAD = "The request was not understood.";

export async function POST(request: Request) {
  if (!CHAIN || !FACTORY || !publicClient || !process.env.BLOB_READ_WRITE_TOKEN) return fail(503, "Token profiles are not set up on this site.");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, BAD);
  }
  const launch = form.get("launch");
  const signature = form.get("signature");
  const time = Number(form.get("time"));
  const image = form.get("image");
  const detailsText = form.get("details");
  if (typeof launch !== "string" || !isAddress(launch) || typeof signature !== "string" || !isHex(signature) || !Number.isInteger(time)) return fail(400, BAD);
  if ((image !== null && !(image instanceof Blob)) || (detailsText !== null && typeof detailsText !== "string") || (image === null && detailsText === null)) return fail(400, BAD);
  if (Math.abs(Date.now() / 1000 - time) > SIGNATURE_WINDOW) return fail(400, "That signature has expired. Try again.");

  let bytes: ArrayBuffer | null = null;
  let contentType: ReturnType<typeof sniffImage> = null;
  if (image) {
    if (image.size === 0 || image.size > IMAGE_MAX_BYTES) return fail(413, "The image is too large.");
    bytes = await image.arrayBuffer();
    contentType = sniffImage(new Uint8Array(bytes));
    if (!contentType) return fail(415, "Use a PNG, JPEG or WebP picture.");
  }
  let details: Details | null = null;
  if (detailsText !== null) {
    if (detailsText.length > 2000) return fail(413, "The description or links are too long.");
    try {
      details = cleanDetails(JSON.parse(detailsText) as Partial<Details>);
    } catch {
      return fail(400, BAD);
    }
    // The text must be exactly what the cleaned form looks like, so what was signed is what gets stored.
    if (JSON.stringify(details) !== detailsText || Object.keys(detailErrors(details)).length) return fail(400, "The description or links are not acceptable.");
  }

  // The launch must come from the Ninja factory, and the signature must be its creator's.
  let creator: `0x${string}`;
  try {
    if (!(await publicClient.readContract({ address: FACTORY, abi: factoryAbi, functionName: "isLaunch", args: [launch] }))) return fail(404, "That is not a Ninja launch.");
    creator = await publicClient.readContract({ address: launch, abi: launchAbi, functionName: "creator" });
  } catch {
    return fail(502, "Could not read the launch from the chain. Try again.");
  }
  const message = profileMessage(CHAIN.id, launch, bytes ? await sha256Hex(bytes) : "none", detailsText !== null ? await sha256Hex(detailsText) : "none", time);
  const signed = await publicClient.verifyMessage({ address: creator, message, signature }).catch(() => false);
  if (!signed) return fail(403, "Only the wallet that created this launch can set its profile.");

  if (bytes && contentType) {
    try {
      await put(imagePath(CHAIN.id, launch), bytes, { access: "public", contentType, addRandomSuffix: false, allowOverwrite: false, cacheControlMaxAge: 31536000 });
    } catch (e) {
      if (/already exists/i.test((e as Error)?.message ?? "")) return fail(409, "This launch already has an image. It cannot be changed.");
      return fail(502, "The image could not be saved. Try again.");
    }
  }
  if (detailsText !== null) {
    try {
      await put(detailsPath(CHAIN.id, launch), detailsText, { access: "public", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 });
    } catch {
      return fail(502, "The description and links could not be saved. Try again.");
    }
  }
  return Response.json({ ok: true });
}
