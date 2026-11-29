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

/** Keeps only images a Gemini vision pass finds relevant to the category; falls back to the unfiltered list. */
async function relevant(refs: StyleRef[], kind: Kind, category: string): Promise<StyleRef[]> {
  if (refs.length < 6 || (!process.env.GEMINI_API_KEY && !hasLLM())) return refs;
  try {
    const pairs = (await Promise.all(refs.slice(0, 20).map(async (r) => ({ r, img: (await fetchRefs([r.url], 1))[0] })))).filter((p) => p.img);
    if (pairs.length < 4) return refs;
    const imgs = pairs.map((p) => p.img);
    const What: Record<Kind, string> = { logo: "a logo, logomark or wordmark (not a photo, not a UI screen)", identity: "a brand identity system: logo in use, stationery, posters, brand guidelines pages", website: "a website or landing page design", packaging: "product packaging design" };
    const run = (model: Parameters<typeof generateObject>[0]["model"]) => generateObject({
      model, maxRetries: 2, schema: z.object({ keep: z.array(z.number()).describe("indexes of good, relevant images, best first") }),
      messages: [{ role: "user", content: [...imgs.map((x) => ({ type: "file" as const, data: x.data, mediaType: x.mediaType })), { type: "text" as const, text: `${imgs.length} images, index from 0. Keep only those that clearly show ${What[kind]} and are well crafted enough to inspire a ${category} brand. Drop memes, people photos, screenshots of text, low quality and off-topic images.` }] }],
    });
    const { object } = await run(gemini(FILTER)).catch((e) => { if (!process.env.GEMINI_API_KEY) throw e; return run(FILTER); });
    const kept = object.keep.filter((i) => i >= 0 && i < imgs.length);
    const out = kept.map((i) => pairs[i].r);
    return out.length >= 4 ? out : refs;
  } catch { return refs; }
}

export async function POST(req: Request) {
  const { brief, query, exclude = [], kind = "identity" } = (await req.json()) as { brief: Brief; query?: string; exclude?: string[]; kind?: Kind };
  const d = brief.draft;
  const moods = brief.input.moods.length ? brief.input.moods : ["minimal", "calm"];
  const values = d?.values ?? [];
  const kin = d?.chosenReferences ?? [];
  const category = kin[0]?.category ?? brief.input.describe.split(/[,.]/)[0].slice(0, 40);
  const mood = moods.slice(0, 2).join(" ").toLowerCase();

  // Queries per category, from the strategy: what the company is, its mood, the brands it stands next to.
  const plan: Record<Kind, { arena: string[]; savee: string[]; refero: string[] }> = {
    logo: { arena: [`${category} logo`, `${mood} logo mark`], savee: [`${mood} logo mark`], refero: [] },
    identity: { arena: [`${category} brand identity`, ...kin.slice(0, 1).map((r) => `${r.name} branding`)], savee: [`${mood} ${values[0] ?? ""} brand identity`.trim()], refero: [] },
    website: { arena: [`${mood} website design`], savee: [], refero: [`${category} landing page`, ...kin.slice(0, 1).map((r) => `${r.name} website`)] },
    packaging: { arena: [`${category} packaging design`], savee: [`${mood} packaging`], refero: [] },
  };
  const q = query ? { arena: [query], savee: kind === "website" ? [] : [query], refero: kind === "website" ? [query] : [] } : plan[kind];

  const groups = await Promise.all([
    ...q.refero.map((x) => searchRefero(x)),
    ...q.arena.map((x) => searchArena(x, 20)),
    ...q.savee.map((x) => searchSavee(x, 20)),
  ]);
  const seen = new Set(exclude);
  let out: StyleRef[] = [];
  for (let i = 0; out.length < 20 && i < 30; i++) {
    for (const g of groups) {
      const x = g.refs[i];
      if (x && !seen.has(x.url) && out.length < 20) { seen.add(x.url); out.push({ ...x, kind } as StyleRef); }
    }
  }
  out = (await relevant(out, kind, category)).slice(0, 12);
  const errors = groups.map((g) => g.error).filter(Boolean);
  return Response.json({ refs: out, kind, queries: q, error: out.length ? undefined : errors.join("; "), sources: errors });
}
