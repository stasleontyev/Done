import { generateObject } from "ai";
import { z } from "zod";
import potrace from "potrace";
import sharp from "sharp";
import type { Brief, Narrative } from "../brief";
import { fetchRefs, imageFrom, storeFile } from "./media";
import { GEMINI_RETRIES, gemini, geminiDirect } from "./gemini";
import { sanitizeSvg } from "./llm";
import { canonText } from "./canon";
import { LOGO_CRAFT, PHOTO_CRAFT } from "./craft";
import { brandContext } from "./context";
import { composeAsset, websiteScreen } from "./compose";
import { MOCKUP_SITES, searchTavilyImages } from "../refs/tavily";
import { loadFont, lockupSvg, markParts, wordmarkPath } from "./wordmark";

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
    k("offline") && `${k("offline")} liked non-digital pieces`,
    b.matrix && `Values: ${b.matrix.values.join(", ")}`,
    n.keywords?.length && `Keywords: ${n.keywords.slice(0, 5).join(", ")}`,
    `Mood: ${n.emotion}`,
    `Palette and type of ${n.title}`,
  ].filter(Boolean) as string[];
}

const MARK_STYLES: Record<"monogram" | "emblem", string[]> = {
  monogram: [
    "a lettermark: the first letter of the name, custom-drawn with one distinctive cut or ligature, not a stock font",
    "one simple geometric shape with a single twist (a notch, a fold, a negative-space cut), like Zalando's or Stripe's restraint",
    "a minimal abstract mark from at most two shapes that echoes the brand idea without illustrating the business",
  ],
  emblem: [
    "a simple friendly mascot character drawn with very few bold flat shapes, like a modern pictogram",
    "a characterful emblem: one object or creature from the brand idea, reduced to a bold flat silhouette",
    "a lettermark that turns into a small character (eyes, posture, a gesture) while staying simple",
  ],
};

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

const textOf = (n: Narrative) => n.palette.find((p) => p.role === "text")?.hex ?? "#111111";

/** Wordmark set in the direction's display font, outlined. */
async function setWordmark(b: Brief, n: Narrative) {
  const f = (await loadFont(n.fonts.display)) ?? (await loadFont("Inter"));
  if (!f) return null;
  const tracking = b.name.length <= 5 ? -0.01 : -0.025;
  return wordmarkPath(f.font, b.name, tracking);
}

async function judgeMarks(b: Brief, n: Narrative, imgs: { bytes: Uint8Array; type: string }[]) {
  const run = (model: Parameters<typeof generateObject>[0]["model"]) => generateObject({
    model, schema: Verdict, maxRetries: GEMINI_RETRIES,
    messages: [{ role: "user", content: [
      ...imgs.map((x) => ({ type: "file" as const, data: x.bytes, mediaType: x.type })),
      { type: "text" as const, text: `You are a strict identity art director at a top studio. Score each of the ${imgs.length} logo marks (index from 0, in order) 0-10 for "${b.name}": ${n.markIdea ?? n.bigIdea}. Direction: ${n.title}, ${n.emotion}.
Grade against this canon:
${canonText(["logo"])}
${LOGO_CRAFT}
Punish hard: illustrating the business, clichés, clip-art, more than 3 shapes, detail lost at 16 px, unintended text, anything that looks AI-generated. 8+ only for marks Pentagram would present. In "note", name the principle it follows or breaks.` },
    ] }],
  });
  try {
    const { object } = await run(gemini(JUDGE)).catch((e) => { if (!geminiDirect()) throw e; return run(JUDGE); });
    return object.scores.filter((s) => s.index >= 0 && s.index < imgs.length);
  } catch { return imgs.map((_, i) => ({ index: i, score: 6, note: "" })); }
}

/**
 * Logo by archetype. Wordmark: the name in the display font only. Monogram / emblem: three image-model candidates under the logo canon,
 * an art-director pass, one regeneration round if the best scores under 6, the winner traced to vector and locked up with the wordmark.
 */
export async function makeMarks(b: Brief, n: Narrative) {
  const archetype = n.archetype ?? "monogram";
  const word = await setWordmark(b, n);
  const wordmarkSvg = word ? lockupSvg({ word, wordColor: textOf(n) }) : undefined;
  if (archetype === "wordmark") return { wordmarkSvg, lockupSvg: wordmarkSvg, candidates: [], model: "font" };

  const refs = await fetchRefs(liked(b, "logo"), 3);
  const prompt = (style: string, critique = "") => [
    `Design a logo mark (symbol only, no name) for "${b.name}" (${b.input.describe}).`,
    `Brand idea: ${n.markIdea ?? n.bigIdea}. Direction "${n.title}" (${n.philosophy ?? ""}): ${n.howWeLook}. Feeling: ${n.emotion}.`,
    `Make it ${style}.`,
    LOGO_CRAFT,
    refs.length ? "The attached images are logos the founder likes: match their level of craft and restraint, never copy their shapes." : "",
    critique && `A previous attempt was rejected by the art director: ${critique}. Fix that.`,
    "Output: one solid black mark, perfectly flat vector style, centred on a pure white background, generous margin.",
    "No words, no gradients, no shadows, no box or frame, no mockup, no photo. It must read clearly at 16 px.",
  ].filter(Boolean).join(" ");

  const round = async (critique = "") => {
    const shots = await Promise.allSettled(MARK_STYLES[archetype].map((st) => imageFrom(prompt(st, critique), refs, "1:1")));
    const imgs = shots.flatMap((s) => (s.status === "fulfilled" ? [s.value] : []));
    if (!imgs.length) throw new Error(shots.map((s) => (s.status === "rejected" ? String(s.reason).slice(0, 160) : "")).join(" | "));
    return { imgs, scores: await judgeMarks(b, n, imgs) };
  };
  const top = (r: Awaited<ReturnType<typeof round>>) => [...r.scores].sort((a, c) => c.score - a.score)[0] ?? { index: 0, score: 6, note: "" };

  let r = await round();
  if (top(r).score < 6) {
    const again = await round(r.scores.map((s) => s.note).filter(Boolean).join(" ")).catch(() => null);
    if (again && top(again).score > top(r).score) r = again;
  }
  const best = top(r);
  const stamp = Date.now();
  const urls = await Promise.all(r.imgs.map((x, i) => storeFile(`marks/${b.id}-${n.id}-${stamp}-${i}`, x.bytes, x.type)));
  const candidates = r.imgs.map((_, i) => {
    const s = r.scores.find((x) => x.index === i);
    return { url: urls[i], score: s?.score ?? 0, note: s?.note ?? "", chosen: i === best.index };
  });
  if (best.score < 5) return { wordmarkSvg, lockupSvg: wordmarkSvg, candidates, model: r.imgs[0].model }; // all weak: fall back to the wordmark
  const markSvg = await trace(r.imgs[best.index].bytes, accentOf(n));
  const parts = markParts(markSvg);
  const lockup = word ? lockupSvg({ word, wordColor: textOf(n), mark: parts }) : undefined;
  return { markUrl: urls[best.index], markSvg, wordmarkSvg, lockupSvg: lockup, candidates, model: r.imgs[best.index].model };
}

const MOCKUPS: { kind: string; label: string; aspect: "16:9" | "4:3" | "3:4" | "1:1"; ask: (b: Brief, n: Narrative) => string }[] = [
  { kind: "website", label: "Website", aspect: "16:9", ask: (b, n) => `A photorealistic shot of a modern laptop on a clean desk in soft daylight, its screen showing the "${b.name}" website homepage: the logo top left, the headline "${n.tagline}" large in the brand display type, one strong image, generous whitespace. Editorial product photography, shallow depth of field.` },
  { kind: "poster", label: "In the world", aspect: "3:4", ask: (b, n) => `A photorealistic street scene: a large printed poster for "${b.name}" on a city wall or bus shelter, featuring the logo and the headline "${n.tagline}" in the brand colours. Real environment, people passing slightly blurred, late afternoon light.` },
  { kind: "stationery", label: "Identity", aspect: "4:3", ask: (b) => `A photorealistic flat lay of "${b.name}" brand identity: business cards (front with the logo, back with contact details), a letterhead, an envelope and a small branded object, on a textured paper surface. Studio lighting, crisp shadows, premium print finish.` },
];

/** Four lifelike mockups, each given the chosen mark and the founder's liked identity/website references. */
export async function makeMockups(b: Brief, n: Narrative) {
  const lockPng = n.lockupSvg ? await sharp(Buffer.from(n.lockupSvg.replace("<svg ", '<svg width="1600" '))).flatten({ background: "#ffffff" }).png().toBuffer().catch(() => null) : null;
  const mark = lockPng ? [{ data: new Uint8Array(lockPng), mediaType: "image/png" }] : n.markUrl ? await fetchRefs([n.markUrl], 1) : [];
  const style = await fetchRefs([...liked(b, "identity"), ...liked(b, "website")], 2);
  const world = await fetchRefs([...liked(b, "offline"), ...liked(b, "packaging")], 2);
  const look = `Brand palette: ${n.palette.map((p) => `${p.name} ${p.hex} (${p.role})`).join(", ")}. Display type like ${n.fonts.display}, text type like ${n.fonts.text}. Mood: ${n.emotion}. ${n.howWeLook} Art direction: styled like a premium, art-directed mockup collection (minimal set, soft natural daylight, real paper, fabric and stone, considered props, gentle long shadows, generous empty space); the accent used sparingly; one consistent light and colour grade; real materials; no gradients, glow or generic 3D.\n${PHOTO_CRAFT}\n${brandContext(b, n)}`;
  const intro = [mark.length && "The first attached image is the brand's logo: reproduce it exactly as given (shapes, letters, colours), never redraw or restyle it.", style.length && "Other attached images are references the founder likes for the overall feel; do not copy them."].filter(Boolean).join(" ");
  const stamp = Date.now();
  const out = await Promise.allSettled(MOCKUPS.map(async (m) => {
    // Two steps for printed pieces: 1) the flat artwork, composed in the brand fonts; 2) that exact artwork placed into a scene.
    if (m.kind === "poster" || m.kind === "stationery") {
      const art = await composeAsset(b, n, m.kind === "poster" ? "poster" : "card", m.kind === "poster" ? "Poster" : "Business card");
      const flat = await fetchRefs(art.urls.map((u) => u.url), 2);
      const scene = (await searchTavilyImages(m.kind === "poster" ? "poster mockup street" : "business card stationery mockup", MOCKUP_SITES).catch(() => ({ refs: [] }))).refs;
      const styleRefs = await fetchRefs(scene.map((x) => x.url), 2);
      const img = await imageFrom(`${m.ask(b, n)} ${look}
The first ${flat.length} attached image(s) are the finished flat artwork: place exactly this artwork, unchanged (same layout, letters, colours), onto the ${m.kind === "poster" ? "poster" : "business cards (front and back)"} in the scene. The other attached images are premium mockup photographs: match their art direction (set, light, props, camera angle), never their content. No other text. No watermark.`, [...flat, ...styleRefs], m.aspect);
      return { kind: m.kind, label: m.label, url: await storeFile(`mockups/${b.id}-${n.id}-${m.kind}-${stamp}`, img.bytes, img.type), model: `${img.model} (2 steps)` };
    }
    if (m.kind === "website") {
      const w = await websiteScreen(b, n);
      return { kind: m.kind, label: m.label, url: await storeFile(`mockups/${b.id}-${n.id}-${m.kind}-${stamp}`, w.bytes, "image/png"), model: w.model };
    }
    const img = await imageFrom(`${m.ask(b, n)} ${look} ${intro} Spell every word exactly as given. No watermark.`, [...mark, ...(m.kind === "poster" || m.kind === "stationery" ? (world.length ? world : style) : style)], m.aspect);
    return { kind: m.kind, label: m.label, url: await storeFile(`mockups/${b.id}-${n.id}-${m.kind}-${stamp}`, img.bytes, img.type), model: img.model };
  }));
  const mockups = out.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  if (!mockups.length) throw new Error(out.map((r) => (r.status === "rejected" ? String(r.reason).slice(0, 160) : "")).join(" | "));
  return { mockups };
}
