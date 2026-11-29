import type { Brief } from "@/lib/brief";
import { searchArena, type StyleRef } from "@/lib/arena";
import { searchSavee } from "@/lib/refs/savee";
import { searchRefero } from "@/lib/refs/refero";

export const maxDuration = 60;

/**
 * Moodboard candidates for the last onboarding step. It runs after values, onlyness and purpose,
 * so queries come from those answers plus moods and kindred brands. Three sources, blended:
 * Are.na (designers' channels), Savee (curated visual saves), Refero (real product and site screens).
 */
export async function POST(req: Request) {
  const { brief, query, exclude = [] } = (await req.json()) as { brief: Brief; query?: string; exclude?: string[] };
  const d = brief.draft;
  const moods = brief.input.moods.length ? brief.input.moods : ["minimal", "calm"];
  const values = d?.values ?? [];
  const kin = d?.chosenReferences ?? [];
  const category = kin[0]?.category ?? brief.input.describe.split(/[,.]/)[0].slice(0, 40);
  const feel = [...values.slice(0, 2), moods[0]].filter(Boolean).join(" ");

  const arenaQ = query ? [query] : [
    `${feel} brand identity`,
    ...kin.slice(0, 2).map((r) => `${r.name} branding`),
    `${moods.slice(0, 2).join(" ")} ${values[2] ?? "typography"}`,
  ];
  const saveeQ = query ? [query] : [`${moods[0]} ${values[0] ?? ""} branding`.trim()];
  const referoQ = query ? query : `${category} ${moods[0]}`.trim();

  const groups = await Promise.all([
    ...arenaQ.map((q) => searchArena(q, 24)),
    ...saveeQ.map((q) => searchSavee(q, 24)),
    searchRefero(referoQ),
    ...(!query && kin[0] ? [searchRefero(`${kin[0].name} website`)] : []), // second Refero pull: Are.na search is Premium only
  ]);
  const seen = new Set(exclude);
  const out: StyleRef[] = [];
  // Round-robin across every query of every source, so no single library dominates.
  for (let i = 0; out.length < 18 && i < 30; i++) {
    for (const g of groups) {
      const x = g.refs[i];
      if (x && !seen.has(x.url) && out.length < 18) { seen.add(x.url); out.push(x); }
    }
  }
  const errors = groups.map((g) => g.error).filter(Boolean);
  return Response.json({ refs: out, queries: { arena: arenaQ, savee: saveeQ, refero: referoQ }, error: out.length ? undefined : errors.join("; "), sources: errors });
}
