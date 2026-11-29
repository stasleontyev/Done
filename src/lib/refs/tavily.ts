import type { StyleRef } from "../arena";

// Behance and Pinterest images through Tavily's image search (no extra key: uses TAVILY_API_KEY).
// Pinterest has no public search API; Tavily indexes its pin pages and returns their images.

export const DESIGN_SITES = ["behance.net", "pinterest.com"];

export async function searchTavilyImages(query: string, domains = DESIGN_SITES): Promise<{ refs: StyleRef[]; error?: string }> {
  if (!process.env.TAVILY_API_KEY) return { refs: [], error: "tavily: no TAVILY_API_KEY" };
  try {
    const r = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.TAVILY_API_KEY}` },
      body: JSON.stringify({ query, search_depth: "basic", include_images: true, include_image_descriptions: true, include_domains: domains, max_results: 12 }),
      signal: AbortSignal.timeout(6000),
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

/** Art-directed mockup collections, used only as style references for generated scenes (their files are never used). */
export const MOCKUP_SITES = ["mockups.directory", "orbyt.studio", "artdirected.design", "mockup.maison", "showcasebh.com", "akoyamockups.com", "unblast.com", "graphicforfree.com", "wannathis.one", "minimalmockups.com"];
