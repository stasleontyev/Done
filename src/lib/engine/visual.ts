import { generateObject } from "ai";
import { z } from "zod";
import potrace from "potrace";
import type { Brief, Narrative } from "../brief";
import { fetchRefs, imageFrom, storeFile } from "./media";
import { GEMINI_RETRIES, gemini, geminiDirect } from "./gemini";
import { sanitizeSvg } from "./llm";

// Visual engine: logo marks and mockups drawn by Nano Banana Pro from the approved direction and the founder's liked references.

const JUDGE = process.env.JUDGE_MODEL || "google/gemini-3.1-pro-preview";
const accentOf = (n: Narrative) => n.palette.find((p) => p.role === "accent")?.hex ?? "#111111";
const liked = (b: Brief, kind: string) => (b.input.styleRefs ?? []).filter((r) => r.kind === kind || (!r.kind && kind === "identity")).map((r) => r.url);

/** What the visuals were made from, shown to the founder next to the result. */
export function madeFrom(b: Brief, n: Narrative): string[] {
  const k = (kind: string) => liked(b, kind).length;
  return [
    k("logo") && `${k("logo")} liked logos`,
    k("identity") && `${k("identity")} liked identity references`,
    k("website") && `${k("website")} liked websites`,
    b.matrix && `Values: ${b.matrix.values.join(", ")}`,
    n.keywords?.length && `Keywords: ${n.keywords.slice(0, 5).join(", ")}`,
    `Mood: ${n.emotion}`,
    `Palette and type of ${n.title}`,
  ].filter(Boolean) as string[];
}

const MARK_STYLES = [
  "a bold geometric symbol built from 2 to 3 simple shapes",
  "a confident abstract mark with one clever negative-space idea",
  "a lettermark from the first letter of the name, custom-drawn, not a font",
];

/** Black-on-white raster mark → vector SVG filled with the accent colour. */
function trace(png: Uint8Array, color: string): Promise<string | undefined> {
  return new Promise((res) => {
    potrace.trace(Buffer.from(png), { color, background: "transparent", turdSize: 40, optTolerance: 0.4, threshold: 140 }, (err: Error | null, svg: string) => {
      if (err || !svg) return res(undefined);
      res(sanitizeSvg(svg.replace(/\swidth="\d+"\s+height="\d+"/, "")));
    });
  });
}

const Verdict = z.object({
  scores: z.array(z.object({ index: z.number(), score: z.number().min(0).max(10), note: z.string().describe("One short sentence a designer would say") })),
});

/** Three candidates, a Gemini art-director pass, the best one traced to vector. Weak sets (best < 6) keep the previous mark. */
export async function makeMarks(b: Brief, n: Narrative) {
  const refs = await fetchRefs(liked(b, "logo"), 3);
  const idea = n.markIdea ?? n.bigIdea;
  const base = (style: string) => [
    `Design a logo mark for "${b.name}" (${b.input.describe}).`,
    `Brand idea: ${idea}. Direction "${n.title}": ${n.howWeLook}. Feeling: ${n.emotion}.`,
    `Make it ${style}.`,
    refs.length ? "The attached images are logos the founder likes: match their level of craft and restraint, never copy their shapes." : "",
    "Output: one solid black mark, perfectly flat vector style, centred on a pure white background, generous margin.",
    "No text or words unless the mark is a letter, no gradients, no shadows, no outlines of a box, no mockup, no photo. Must read clearly at 16 px.",
  ].filter(Boolean).join(" ");
  const shots = await Promise.allSettled(MARK_STYLES.map((st) => imageFrom(base(st), refs, "1:1")));
  const ok = shots.map((s) => (s.status === "fulfilled" ? s.value : null));
  const imgs = ok.filter(Boolean) as NonNullable<(typeof ok)[number]>[];
  if (!imgs.length) throw new Error(shots.map((s) => (s.status === "rejected" ? String(s.reason).slice(0, 160) : "")).join(" | "));

  // Art director: score each candidate on its own merits.
  let scores = imgs.map((_, i) => ({ index: i, score: 6, note: "" }));
  try {
    const run = (model: Parameters<typeof generateObject>[0]["model"]) => generateObject({
      model, schema: Verdict, maxRetries: GEMINI_RETRIES,
      messages: [{ role: "user", content: [
        ...imgs.map((x) => ({ type: "file" as const, data: x.bytes, mediaType: x.type })),
        { type: "text" as const, text: `You are a strict identity art director. Score each of the ${imgs.length} logo marks (index from 0, in order) 0-10 for "${b.name}": ${idea}. Reward: a single memorable idea, clean silhouette, works at 16 px, fits "${n.emotion}". Punish: clichés (lightbulbs, swooshes, generic globes, shields with checkmarks), clip-art, too many details, text that isn't intended, anything that looks AI-generated. Be harsh: 8+ only for marks a top studio would present.` },
      ] }],
    });
    const { object } = await run(gemini(JUDGE)).catch((e) => { if (!geminiDirect()) throw e; return run(JUDGE); });
    scores = object.scores.filter((s) => s.index >= 0 && s.index < imgs.length);
  } catch { /* judge down: keep the first */ }

  const stamp = Date.now();
  const urls = await Promise.all(imgs.map((x, i) => storeFile(`marks/${b.id}-${n.id}-${stamp}-${i}`, x.bytes, x.type)));
  const best = [...scores].sort((a, c) => c.score - a.score)[0] ?? { index: 0, score: 6, note: "" };
  const candidates = imgs.map((_, i) => {
    const s = scores.find((x) => x.index === i);
    return { url: urls[i], score: s?.score ?? 0, note: s?.note ?? "", chosen: i === best.index };
  });
  if (best.score < 5) return { candidates, model: imgs[0].model }; // all weak: keep the current mark, show the attempts
  const svg = await trace(imgs[best.index].bytes, accentOf(n));
  return { markUrl: urls[best.index], markSvg: svg, candidates, model: imgs[best.index].model };
}

const MOCKUPS: { kind: string; label: string; aspect: "16:9" | "4:3" | "3:4" | "1:1"; ask: (b: Brief, n: Narrative) => string }[] = [
  { kind: "website", label: "Website", aspect: "16:9", ask: (b, n) => `A photorealistic shot of a modern laptop on a clean desk in soft daylight, its screen showing the "${b.name}" website homepage: the logo top left, the headline "${n.tagline}" large in the brand display type, one strong image, generous whitespace. Editorial product photography, shallow depth of field.` },
  { kind: "app", label: "App", aspect: "3:4", ask: (b, n) => `A photorealistic close-up of a hand holding a modern smartphone outdoors, the screen showing the "${b.name}" app: logo, the line "${n.tagline}", clean interface cards in the brand palette. Natural light, real skin texture, blurred background.` },
  { kind: "poster", label: "In the world", aspect: "3:4", ask: (b, n) => `A photorealistic street scene: a large printed poster for "${b.name}" on a city wall or bus shelter, featuring the logo and the headline "${n.tagline}" in the brand colours. Real environment, people passing slightly blurred, late afternoon light.` },
  { kind: "stationery", label: "Identity", aspect: "4:3", ask: (b) => `A photorealistic flat lay of "${b.name}" brand identity: business cards (front with the logo, back with contact details), a letterhead, an envelope and a small branded object, on a textured paper surface. Studio lighting, crisp shadows, premium print finish.` },
];

/** Four lifelike mockups, each given the chosen mark and the founder's liked identity/website references. */
export async function makeMockups(b: Brief, n: Narrative) {
  const mark = n.markUrl ? await fetchRefs([n.markUrl], 1) : [];
  const style = await fetchRefs([...liked(b, "identity"), ...liked(b, "website")], 2);
  const look = `Brand palette: ${n.palette.map((p) => `${p.name} ${p.hex} (${p.role})`).join(", ")}. Display type like ${n.fonts.display}, text type like ${n.fonts.text}. Mood: ${n.emotion}. ${n.howWeLook}`;
  const intro = [mark.length && "The first attached image is the brand's logo mark: reproduce it exactly, in the brand accent colour or white, never redraw it.", style.length && "Other attached images are references the founder likes for the overall feel; do not copy them."].filter(Boolean).join(" ");
  const stamp = Date.now();
  const out = await Promise.allSettled(MOCKUPS.map(async (m) => {
    const img = await imageFrom(`${m.ask(b, n)} ${look} ${intro} Spell every word exactly as given. No watermark.`, [...mark, ...style], m.aspect);
    return { kind: m.kind, label: m.label, url: await storeFile(`mockups/${b.id}-${n.id}-${m.kind}-${stamp}`, img.bytes, img.type), model: img.model };
  }));
  const mockups = out.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  if (!mockups.length) throw new Error(out.map((r) => (r.status === "rejected" ? String(r.reason).slice(0, 160) : "")).join(" | "));
  return { mockups };
}
