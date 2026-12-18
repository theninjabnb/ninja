// Generate brand art with the OpenAI Images API.
//   OPENAI_API_KEY=... node scripts/generate-art.mjs commit reveal --confirm
// Without --confirm it only lists what would be generated. The key is read from the environment and never written.
import { mkdir, readFile, writeFile } from "node:fs/promises";

const { suffix, assets } = JSON.parse(await readFile(new URL("../design/prompts.json", import.meta.url)));
const args = process.argv.slice(2);
const picked = args.filter((a) => !a.startsWith("--"));
const names = picked.length ? picked : Object.keys(assets);
const model = process.env.OPENAI_IMAGE_MODEL ?? "gpt-image-2.6-sunburst";
const unknown = names.filter((n) => !assets[n]);
if (unknown.length) throw new Error(`Unknown asset: ${unknown.join(", ")}`);

console.log(`${names.length} high-quality image(s) with ${model}: ${names.join(", ")}`);
if (!args.includes("--confirm")) {
  console.log("Nothing generated. Check current image pricing, then add --confirm.");
  process.exit(0);
}
if (!process.env.OPENAI_API_KEY) throw new Error("Set OPENAI_API_KEY first");

const out = new URL("../design/art-openai/", import.meta.url);
await mkdir(out, { recursive: true });
for (const name of names) {
  const { size, prompt } = assets[name];
  const body = { model, size, quality: "high", output_format: "png", prompt: `${prompt} ${suffix}` };
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${name}: ${json.error?.message ?? res.status}`);
  const id = `${name}-${Date.now()}`;
  await writeFile(new URL(`${id}.png`, out), Buffer.from(json.data[0].b64_json, "base64"));
  await writeFile(new URL(`${id}.json`, out), JSON.stringify({ ...body, created: new Date().toISOString(), usage: json.usage }, null, 2));
  console.log(`Saved design/art-openai/${id}.png`);
}
