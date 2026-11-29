import type { StyleRef } from "../arena";

// Behance, Dribbble and Pinterest images through Tavily's image search (no extra key: uses TAVILY_API_KEY).
// Pinterest has no public search API; Tavily indexes its pin pages and returns their images.

export const DESIGN_SITES = ["behance.net", "dribbble.com", "pinterest.com"];

export async function searchTavilyImages(query: string, domains = DESIGN_SITES): Promise<{ refs: StyleRef[]; error?: string }> {
  if (!process.env.TAVILY_API_KEY) return { refs: [], error: "tavily: no TAVILY_API_KEY" };
  try {
    const r = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.TAVILY_API_KEY}` },
      body: JSON.stringify({ query, search_depth: "advanced", include_images: true, include_image_descriptions: true, include_domains: domains, max_results: 12 }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) return { refs: [], error: `tavily ${r.status}` };
    const j = (await r.json()) as { images?: (string | { url: string; description?: string })[]; results?: { url: string; title?: string }[] };
    const site = (u: string) => DESIGN_SITES.find((d) => u.includes(d.split(".")[0])) ?? "web";
    const refs = (j.images ?? [])
      .map((x) => (typeof x === "string" ? { url: x, description: "" } : x))
      .filter((x) => /^https:\/\//.test(x.url) && !/\.(svg|gif)(\?|$)/i.test(x.url))
      .map((x) => ({ url: x.url, title: (x.description ?? "").slice(0, 80), source: site(x.url) }));
    return refs.length ? { refs } : { refs, error: "tavily images empty" };
  } catch (e) { return { refs: [], error: `tavily ${e instanceof Error ? e.message : e}` }; }
}
