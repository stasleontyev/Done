import { generateObject } from "ai";
import { z } from "zod";
import type { Brief } from "@/lib/brief";
import { fetchRefs } from "@/lib/engine/media";
import { gemini } from "@/lib/engine/gemini";
import { hasLLM } from "@/lib/engine/llm";
import { searchArena, type StyleRef } from "@/lib/arena";
import { searchSavee } from "@/lib/refs/savee";
import { searchRefero } from "@/lib/refs/refero";
import { searchTavilyImages } from "@/lib/refs/tavily";
import sharp from "sharp";

export const maxDuration = 90;
const FILTER = process.env.FILTER_MODEL || "google/gemini-2.5-flash";
const FILTER_FALLBACK = "google/gemini-3.1-pro-preview";

/**
 * Moodboard candidates for the last onboarding step. It runs after values, onlyness and purpose,
 * so queries come from those answers plus moods and kindred brands. Three sources, blended:
 * Are.na (designers' channels), Savee (curated visual saves), Refero (real product and site screens).
 */
type Kind = "logo" | "identity" | "website" | "offline" | "photo";

const WHAT: Record<Kind, string> = {
  logo: "an actual logo: a wordmark, logotype, monogram or symbol on a plain background, or a logo sheet. NOT a photo, poster, illustration, pattern, UI screen or random artwork",
  identity: "a brand identity system: logo applied on stationery, signage, posters or brand guideline pages",
  website: "a website or landing page design",
  photo: "a real photograph (not graphics, illustration, 3D render, collage, text or a UI): it shows a photographic style, light and mood a brand could use",
  offline: "the brand applied in the physical world: a billboard, poster, signage, shop front, vehicle livery, tote bag, t-shirt, merch or packaging",
};

/**
 * Strict art-director filter: Gemini scores every image 0-10 against the brand's strategy and the tab's purpose.
 * Only images scoring 6+ survive, best first. If the judge is down, the raw list is returned.
 */
async function relevant(refs: StyleRef[], kind: Kind, strategy: string): Promise<StyleRef[]> {
  if (!refs.length || (!process.env.GEMINI_API_KEY && !hasLLM())) return refs;
  try {
    // Downloaded and shrunk to 320 px JPEG: a fraction of the upload and of the model's time.
    const small = async (u: string) => {
      const x = (await fetchRefs([u], 1))[0];
      if (!x) return undefined;
      try { return { data: new Uint8Array(await sharp(Buffer.from(x.data)).flatten({ background: "#ffffff" }).resize(320, 320, { fit: "inside" }).jpeg({ quality: 70 }).toBuffer()), mediaType: "image/jpeg" }; }
      catch { return x; }
    };
    const all = (await Promise.all(refs.slice(0, 30).map(async (r) => ({ r, img: await small(r.url) })))).filter((p): p is { r: StyleRef; img: NonNullable<Awaited<ReturnType<typeof small>>> } => !!p.img);
    // Perceptual dedupe: the same screen or logo at another size, crop or URL counts once.
    const hashes: number[][] = [];
    const pairs: typeof all = [];
    for (const p of all) {
      const h = await dhash(p.img.data);
      if (h !== null && hashes.some((x) => hamming(x, h) <= 32)) continue;
      if (h !== null) hashes.push(h);
      pairs.push(p);
    }
    if (!pairs.length) return refs;
    const run = (model: Parameters<typeof generateObject>[0]["model"]) => generateObject({
      model, maxRetries: 2,
      schema: z.object({ scores: z.array(z.object({ index: z.number(), score: z.number().min(0).max(10) })) }),
      messages: [{ role: "user", content: [...pairs.map((p) => ({ type: "file" as const, data: p.img.data, mediaType: p.img.mediaType })), { type: "text" as const, text: `You are a senior brand designer picking references for a client. ${pairs.length} images, index from 0.
The brand: ${strategy}
This board is for: ${WHAT[kind]}.
Judge mood and craft, not industry: a reference from another industry is fine if its feeling fits.
Score each image 0-10: 0-3 if it is not ${kind === "logo" ? "a logo" : "the right kind of artefact"}, a meme, people photo, text screenshot or low craft; 4-5 if its mood clashes with the brand's moods; 6-7 if it shares the brand's mood and could inspire it; 8-10 if a top studio would pin it for this brand.` }] }],
    });
    const { object } = await run(gemini(FILTER)).catch(() => run(gemini(FILTER_FALLBACK)));
    // 6+ is a good fit; if fewer than 8 pass, top up with the best 5s and 4s so a tab is never empty because the judge was strict.
    const ranked = object.scores.filter((x) => x.index >= 0 && x.index < pairs.length).sort((x, y) => y.score - x.score);
    const good = ranked.filter((x) => x.score >= 6);
    const keep = good.length >= 8 ? good : ranked.filter((x) => x.score >= 4).slice(0, Math.max(8, good.length));
    return keep.map((x) => pairs[x.index].r);
  } catch (e) { console.error("style-refs filter", e); return refs; }
}

/** 256-bit difference hash (17x16 greyscale, small tolerance so flat backgrounds don't flip bits), for near-duplicate detection. */
async function dhash(data: Uint8Array): Promise<number[] | null> {
  try {
    const W = 17, H = 16;
    const px = await sharp(Buffer.from(data)).flatten({ background: "#ffffff" }).greyscale().resize(W, H, { fit: "fill" }).raw().toBuffer();
    const bits: number[] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W - 1; x++) bits.push(px[y * W + x] > px[y * W + x + 1] + 4 ? 1 : 0);
    return bits;
  } catch { return null; }
}
const hamming = (a: number[], b: number[]) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);

/** One image per source page, and no repeats of the same file or the same site screen. */
function dedupe(refs: StyleRef[], exclude: string[], perSite: number): StyleRef[] {
  const seen = new Set(exclude.map((u) => u.split("?")[0]));
  const sites = new Map<string, number>();
  const titles = new Set<string>();
  return refs.filter((r) => {
    const file = r.url.split("?")[0];
    let site = "";
    try { site = r.link ? new URL(r.link).hostname.replace(/^www\./, "") : ""; } catch { /* keep */ }
    const t = r.title.trim().toLowerCase();
    if (seen.has(file) || (t.length > 3 && titles.has(t))) return false;
    if (site && (sites.get(site) ?? 0) >= perSite) return false;
    seen.add(file); if (t.length > 3) titles.add(t); if (site) sites.set(site, (sites.get(site) ?? 0) + 1);
    return true;
  });
}

export async function POST(req: Request) {
  const { brief, query, exclude = [], kind = "identity", stage = "all", refs: given } = (await req.json()) as { brief: Brief; query?: string; exclude?: string[]; kind?: Kind; stage?: "raw" | "filter" | "all"; refs?: StyleRef[] };
  const d = brief.draft;
  const moods = brief.input.moods.length ? brief.input.moods : ["minimal", "calm"];
  const values = d?.values ?? [];
  const kin = d?.chosenReferences ?? [];
  const category = kin[0]?.category ?? brief.input.describe.split(/[,.]/)[0].slice(0, 40);

  const strategy = [
    `${brief.name || "A new company"}: ${brief.input.describe}`,
    `Mood: ${moods.join(", ")}`,
    values.length && `Values: ${values.join(", ")}`,
    d?.onlyness && `Only we: ${d.onlyness}`,
    d?.purpose && `Purpose: ${d.purpose}`,
    d?.chosenAudiences?.length && `For: ${d.chosenAudiences.map((x) => x.name).join(", ")}`,
    kin.length && `Stands next to: ${kin.map((r) => r.name).join(", ")}`,
  ].filter(Boolean).join(". ");

  // Queries by mood, not by industry: "serious expensive branding" finds better work than "car tuning branding".
  // Two moods per query, rotated, so each query stays broad.
  const ms = (moods.length ? moods : ["minimal", "calm"]).map((m) => m.toLowerCase());
  const m1 = ms[0], m2 = ms[1] ?? ms[0], m3 = ms[2] ?? m2;
  const pair = m1 === m2 ? m1 : `${m1} ${m2}`;
  const pair2 = m2 === m3 ? m2 : `${m2} ${m3}`;
  // Sources by tab: Savee first everywhere; Refero first for websites; Behance and Pinterest (via Tavily) as breadth;
  // Are.na only for photography, where its channels are strong. No Dribbble.
  const plan: Record<Kind, { arena: string[]; savee: string[]; refero: string[]; web: string[] }> = {
    logo: { arena: [], savee: [`${pair} logo`, `${m1} wordmark`], refero: [], web: [`${pair} logo design`] },
    identity: { arena: [], savee: [`${pair} branding`, `${pair2} branding`], refero: [], web: [`${pair} brand identity`] },
    website: { arena: [], savee: [`${m1} website design`], refero: [`${pair} website`, `${pair2} website`], web: [] },
    offline: { arena: [], savee: [`${pair} branding poster`, `${m1} merch design`], refero: [], web: [`${pair} billboard signage branding`] },
    photo: { arena: [`${pair} photography`, `${m1} photography`], savee: [`${pair} photography`], refero: [], web: [] },
  };
  const q = query ? { arena: kind === "photo" ? [`${query} photography`] : [], savee: [query], refero: kind === "website" ? [query] : [], web: kind === "website" || kind === "photo" ? [] : [`${query} ${kind === "logo" ? "logo" : "branding"}`] } : plan[kind];

  // Stage "filter": the browser already shows the raw tiles and sends them back for the art-director pass.
  if (stage === "filter") {
    const out = (await relevant((given ?? []).slice(0, 30), kind, strategy)).slice(0, 12);
    return Response.json({ refs: out, kind });
  }

  // Every source gets 6 s; a slow one is skipped, never waited for.
  const capped = (p: Promise<{ refs: StyleRef[]; error?: string }>, name: string) =>
    Promise.race([p, new Promise<{ refs: StyleRef[]; error?: string }>((res) => setTimeout(() => res({ refs: [], error: `${name}: slower than 6 s, skipped` }), 6000))]);
  const groups = await Promise.all([
    ...(kind === "website" ? q.refero.map((x) => capped(searchRefero(x), "refero")) : []),
    ...q.savee.map((x) => capped(searchSavee(x, 20), "savee")),
    ...q.web.map((x) => capped(searchTavilyImages(x), "web")),
    ...q.arena.map((x) => capped(searchArena(x, 20), "arena")),
  ]);
  // Thin results (a source down, rate-limited or empty): widen with Are.na on the same mood terms.
  if (groups.reduce((t, g) => t + g.refs.length, 0) < 10 && kind !== "photo") groups.push(await capped(searchArena(`${pair} ${kind === "logo" ? "logo" : kind === "website" ? "web design" : "branding"}`, 20), "arena"));
  // Interleave sources, then drop repeats (same file, same title, more than one screen per site).
  const mixed: StyleRef[] = [];
  for (let i = 0; i < 30; i++) for (const g of groups) if (g.refs[i]) mixed.push({ ...g.refs[i], kind } as StyleRef);
  const pool = dedupe(mixed, exclude, kind === "website" ? 1 : 2).slice(0, 30);
  const errors = groups.map((g) => g.error).filter(Boolean);
  const stats = groups.map((g) => `${g.refs[0]?.source ?? "?"}: ${g.refs.length}${g.error ? ` (${g.error})` : ""}`);
  console.log("style-refs", kind, JSON.stringify(q), stats.join(" | "));
  if (stage === "raw") return Response.json({ refs: pool, kind, queries: q, error: pool.length ? undefined : errors.join("; ") || "Nothing found.", sources: errors });
  const out = (await relevant(pool, kind, strategy)).slice(0, 12);
  const errors2 = errors;
  return Response.json({ refs: out, kind, queries: q, stats, error: out.length ? undefined : errors2.length ? errors2.join("; ") : "Nothing good enough for this brand yet. Try a search of your own.", sources: errors });
}
