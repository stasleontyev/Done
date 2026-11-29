import { RETAIL } from "@/lib/fonts";

// Specimen image of a recommended retail face, taken from the foundry's own product page (its og:image / first specimen).
// Only foundry pages from our RETAIL list are fetched. The image is shown with attribution and a link to buy; no font files are used.

export const revalidate = 86400;
const ALLOWED = new Set(Object.values(RETAIL).map((r) => r.url));

export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get("url") ?? "";
  if (!ALLOWED.has(url)) return Response.json({ error: "not a listed foundry page" }, { status: 400 });
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Done brand platform; specimen preview)" }, signal: AbortSignal.timeout(8000) });
    const html = await r.text();
    const pick = (re: RegExp) => html.match(re)?.[1];
    let img = pick(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ?? pick(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)
      ?? pick(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);
    if (img?.startsWith("//")) img = `https:${img}`;
    if (img && img.startsWith("/")) img = new URL(img, url).toString();
    return Response.json({ image: img ?? null }, { headers: { "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch (e) {
    return Response.json({ image: null, error: e instanceof Error ? e.message : String(e) });
  }
}
