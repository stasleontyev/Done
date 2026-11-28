import type { Brief } from "@/lib/brief";
import { searchArena, type StyleRef } from "@/lib/arena";

/** Moodboard candidates for the onboarding style step: several Are.na searches built from the chosen moods, mixed and deduped. */
export async function POST(req: Request) {
  const { brief, query, exclude = [] } = (await req.json()) as { brief: Brief; query?: string; exclude?: string[] };
  const moods = brief.input.moods.length ? brief.input.moods : ["minimal", "calm"];
  const kin = brief.draft?.chosenReferences ?? [];
  const queries = query ? [query] : kin.length ? [
    ...kin.slice(0, 3).map((r) => `${r.name} branding`),
    `${moods.slice(0, 2).join(" ")} ${kin[0].category} identity`,
  ] : [
    `${moods.slice(0, 2).join(" ")} brand identity`,
    `${moods[0]} graphic design`,
    `${moods.slice(1, 3).join(" ") || moods[0]} typography`,
    `${moods[0]} photography`,
  ];
  const results = await Promise.all(queries.map((q) => searchArena(q, 30)));
  const seen = new Set(exclude);
  const out: StyleRef[] = [];
  // Round-robin so each query contributes.
  for (let i = 0; out.length < 16 && i < 30; i++) {
    for (const r of results) {
      const x = r.refs[i];
      if (x && !seen.has(x.url)) { seen.add(x.url); out.push(x); }
    }
  }
  return Response.json({ refs: out.slice(0, 16), queries, error: out.length ? undefined : results.map((r) => r.error).filter(Boolean).join("; ") });
}
