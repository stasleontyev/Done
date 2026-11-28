import type { StyleRef } from "../arena";

// Savee search API (docs.savee.com). Needs a personal token (sv_live_…) with search:read in SAVEE_TOKEN.
// Limits: 20 searches per 5 minutes, 200 per week, so callers should send one or two queries per step.
type Save = { name?: string; url?: string; source_url?: string; media?: { type?: string; thumbnail?: string; original?: string } };

export async function searchSavee(query: string, limit = 24): Promise<{ refs: StyleRef[]; error?: string }> {
  const token = process.env.SAVEE_TOKEN;
  if (!token) return { refs: [], error: "savee: no SAVEE_TOKEN" };
  try {
    const r = await fetch(`https://api.savee.com/v1/search?query=${encodeURIComponent(query)}&limit=${Math.min(30, limit)}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, signal: AbortSignal.timeout(9000),
    });
    if (!r.ok) return { refs: [], error: `savee ${r.status}` };
    const j = (await r.json()) as { data?: Save[] };
    const refs = (j.data ?? [])
      .filter((s) => !s.media?.type || s.media.type === "image")
      .map((s) => ({ url: s.media?.thumbnail ?? s.media?.original ?? "", title: s.name ?? "", link: s.url ?? s.source_url, source: "savee" }))
      .filter((x) => x.url.startsWith("https://"));
    return refs.length ? { refs } : { refs, error: "savee empty" };
  } catch (e) { return { refs: [], error: `savee ${e instanceof Error ? e.message : e}` }; }
}
