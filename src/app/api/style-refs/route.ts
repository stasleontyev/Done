import { generateObject } from "ai";
import { z } from "zod";
import type { Brief } from "@/lib/brief";
import { fetchRefs } from "@/lib/engine/media";
import { gemini } from "@/lib/engine/gemini";
import { hasLLM } from "@/lib/engine/llm";
import { searchArena, type StyleRef } from "@/lib/arena";
import { searchSavee } from "@/lib/refs/savee";
import { searchRefero } from "@/lib/refs/refero";

export const maxDuration = 90;
const FILTER = process.env.FILTER_MODEL || "google/gemini-3.1-pro-preview";

/**
 * Moodboard candidates for the last onboarding step. It runs after values, onlyness and purpose,
 * so queries come from those answers plus moods and kindred brands. Three sources, blended:
 * Are.na (designers' channels), Savee (curated visual saves), Refero (real product and site screens).
 */
type Kind = "logo" | "identity" | "website" | "packaging";

const WHAT: Record<Kind, string> = {
  logo: "an actual logo: a wordmark, logotype, monogram or symbol on a plain background, or a logo sheet. NOT a photo, poster, illustration, pattern, UI screen or random artwork",
  identity: "a brand identity system: logo applied on stationery, signage, posters or brand guideline pages",
  website: "a website or landing page design",
  packaging: "product packaging design",
};

/**
 * Strict art-director filter: Gemini scores every image 0-10 against the brand's strategy and the tab's purpose.
 * Only images scoring 6+ survive, best first. If the judge is down, the raw list is returned.
 */
async function relevant(refs: StyleRef[], kind: Kind, strategy: string): Promise<StyleRef[]> {
  if (!refs.length || (!process.env.GEMINI_API_KEY && !hasLLM())) return refs;
  try {
    const pairs = (await Promise.all(refs.slice(0, 24).map(async (r) => ({ r, img: (await fetchRefs([r.url], 1))[0] })))).filter((p) => p.img);
    if (!pairs.length) return refs;
    const run = (model: Parameters<typeof generateObject>[0]["model"]) => generateObject({
      model, maxRetries: 2,
      schema: z.object({ scores: z.array(z.object({ index: z.number(), score: z.number().min(0).max(10) })) }),
      messages: [{ role: "user", content: [...pairs.map((p) => ({ type: "file" as const, data: p.img.data, mediaType: p.img.mediaType })), { type: "text" as const, text: `You are a senior brand designer picking references for a client. ${pairs.length} images, index from 0.
The brand: ${strategy}
This board is for: ${WHAT[kind]}.
Score each image 0-10: 0-3 if it is not ${kind === "logo" ? "a logo" : "the right kind of artefact"}, is off-topic, a meme, people photo, text screenshot or low craft; 4-5 if it is the right kind but its mood clashes with the brand; 6-7 if it fits the brand's mood and could inspire it; 8-10 if a top studio would pin it for this exact brand. Be strict.` }] }],
    });
    const { object } = await run(gemini(FILTER)).catch((e) => { if (!process.env.GEMINI_API_KEY) throw e; return run(FILTER); });
    return object.scores.filter((x) => x.index >= 0 && x.index < pairs.length && x.score >= 6).sort((x, y) => y.score - x.score).map((x) => pairs[x.index].r);
  } catch (e) { console.error("style-refs filter", e); return refs; }
}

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
  const { brief, query, exclude = [], kind = "identity" } = (await req.json()) as { brief: Brief; query?: string; exclude?: string[]; kind?: Kind };
  const d = brief.draft;
  const moods = brief.input.moods.length ? brief.input.moods : ["minimal", "calm"];
  const values = d?.values ?? [];
  const kin = d?.chosenReferences ?? [];
  const category = kin[0]?.category ?? brief.input.describe.split(/[,.]/)[0].slice(0, 40);
  const mood = moods.slice(0, 2).join(" ").toLowerCase();

  const strategy = [
    `${brief.name || "A new company"}: ${brief.input.describe}`,
    `Mood: ${moods.join(", ")}`,
    values.length && `Values: ${values.join(", ")}`,
    d?.onlyness && `Only we: ${d.onlyness}`,
    d?.purpose && `Purpose: ${d.purpose}`,
    d?.chosenAudiences?.length && `For: ${d.chosenAudiences.map((x) => x.name).join(", ")}`,
    kin.length && `Stands next to: ${kin.map((r) => r.name).join(", ")}`,
  ].filter(Boolean).join(". ");

  // Queries per category, from the strategy. Logos never come from Are.na (its "logo" channels are mostly artwork).
  const plan: Record<Kind, { arena: string[]; savee: string[]; refero: string[] }> = {
    logo: { arena: [], savee: [`${mood} wordmark logotype`, `${moods[0]?.toLowerCase() ?? "minimal"} monogram logo`, `${category} logo design`], refero: [] },
    identity: { arena: [`${category} brand identity`], savee: [`${mood} brand identity guidelines`, ...kin.slice(0, 1).map((r) => `${r.name} branding`)], refero: [] },
    website: { arena: [], savee: [`${mood} website design`], refero: [`${category} website`, `${mood} landing page`, ...kin.slice(0, 1).map((r) => `${r.name} website`)] },
    packaging: { arena: [`${category} packaging design`], savee: [`${mood} packaging design`], refero: [] },
  };
  const q = query ? { arena: kind === "logo" || kind === "website" ? [] : [query], savee: [query], refero: kind === "website" ? [query] : [] } : plan[kind];

  const groups = await Promise.all([
    ...q.refero.map((x) => searchRefero(x)),
    ...q.arena.map((x) => searchArena(x, 20)),
    ...q.savee.map((x) => searchSavee(x, 20)),
  ]);
  // Savee down or empty for logos: fall back to Are.na with tight typographic terms; the strict filter still has to pass them.
  if (kind === "logo" && groups.every((g) => !g.refs.length)) groups.push(...(await Promise.all(["wordmark logotype", `${mood} logotype`].map((x) => searchArena(x, 20)))));
  // Interleave sources, then drop repeats (same file, same title, more than one screen per site).
  const mixed: StyleRef[] = [];
  for (let i = 0; i < 30; i++) for (const g of groups) if (g.refs[i]) mixed.push({ ...g.refs[i], kind } as StyleRef);
  const pool = dedupe(mixed, exclude, kind === "website" ? 1 : 2).slice(0, 24);
  const out = (await relevant(pool, kind, strategy)).slice(0, 12);
  const errors = groups.map((g) => g.error).filter(Boolean);
  return Response.json({ refs: out, kind, queries: q, error: out.length ? undefined : errors.length ? errors.join("; ") : "Nothing good enough for this brand yet. Try a search of your own.", sources: errors });
}
