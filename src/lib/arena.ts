// Style references from Are.na (public channels of designers). Token is optional: ARENA_TOKEN raises limits / unlocks search if required.
export type StyleRef = { url: string; title: string; link?: string; source: string };

type ArenaBlock = { id: number; class?: string; type?: string; title?: string; image?: { display?: { url?: string }; large?: { url?: string }; src?: string; medium?: { src?: string }; large_?: unknown } | null };

const headers = () => ({ Accept: "application/json", ...(process.env.ARENA_TOKEN ? { Authorization: `Bearer ${process.env.ARENA_TOKEN}` } : {}) });

function imageOf(b: ArenaBlock): string | undefined {
  const i = b.image as Record<string, { url?: string; src?: string } | string | undefined> | null | undefined;
  if (!i) return;
  const pick = (k: string) => { const v = i[k]; return typeof v === "string" ? undefined : v?.url ?? v?.src; };
  return pick("large") ?? pick("display") ?? pick("medium") ?? (typeof i.src === "string" ? i.src : undefined);
}

// Are.na search (/v3/search) is Premium only; a free account's token gets 403. Pause for 5 minutes, then try again
// (so upgrading to Premium takes effect without a redeploy).
let premiumMissingUntil = 0;

export async function searchArena(query: string, per = 40): Promise<{ refs: StyleRef[]; error?: string }> {
  if (Date.now() < premiumMissingUntil) return { refs: [], error: "off: Are.na search needs a Premium account" };
  const q = encodeURIComponent(query);
  const tries = [
    `https://api.are.na/v3/search?query=${q}&type=Image&per=${per}`,
    `https://api.are.na/v2/search/blocks?q=${q}&per=${per}`,
  ];
  let error = "";
  for (const url of tries) {
    try {
      const r = await fetch(url, { headers: headers(), signal: AbortSignal.timeout(8000) });
      if (r.status === 403 && url.includes("/v3/")) { premiumMissingUntil = Date.now() + 5 * 60_000; return { refs: [], error: "off: Are.na search needs a Premium account (403)" }; }
      if (!r.ok) { error += `${new URL(url).pathname} ${r.status}${process.env.ARENA_TOKEN ? " (with token)" : " (no token)"}; `; continue; }
      const j = (await r.json()) as { blocks?: ArenaBlock[]; data?: ArenaBlock[] };
      const blocks = j.blocks ?? j.data ?? [];
      const refs = blocks
        .filter((b) => (b.class ?? b.type ?? "Image") === "Image")
        .map((b) => ({ url: imageOf(b) ?? "", title: b.title ?? "", link: `https://www.are.na/block/${b.id}`, source: "are.na" }))
        .filter((x) => x.url.startsWith("https://"));
      if (refs.length) return { refs };
      error += `${new URL(url).pathname} empty; `;
    } catch (e) { error += `${e instanceof Error ? e.message : String(e)}; `; }
  }
  return { refs: [], error };
}
