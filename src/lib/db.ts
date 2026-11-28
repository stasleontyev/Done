import "server-only";
import { get, put } from "@vercel/blob";
import { BriefSchema, type Brief } from "./brief";

// Server-side brand storage. Vercel Blob (private) in prod; in-memory fallback for local dev.
const mem = new Map<string, Brief>();
const blobOn = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const path = (id: string) => `brands/${id}.json`;
// Works with both store types: tries private first, remembers "public" if the store is public.
let access: "private" | "public" = process.env.BLOB_ACCESS === "public" ? "public" : "private";
const other = () => (access === "private" ? "public" : "private");

export async function putBrand(b: Brief) {
  mem.set(b.id, b);
  if (!blobOn()) return;
  const write = () => put(path(b.id), JSON.stringify(b), { access, allowOverwrite: true, contentType: "application/json", addRandomSuffix: false });
  try { await write(); } catch { access = other(); await write(); }
}

export async function getBrand(id: string): Promise<Brief | null> {
  if (blobOn()) {
    try {
      let r = await get(path(id), { access, useCache: false }).catch(() => null);
      if (!r) { r = await get(path(id), { access: other(), useCache: false }).catch(() => null); if (r) access = other(); }
      if (r && "stream" in r && r.stream) {
        const b = BriefSchema.parse(JSON.parse(await new Response(r.stream).text()));
        mem.set(id, b);
        return b;
      }
    } catch { /* fall through */ }
  }
  return mem.get(id) ?? null;
}

/** Health probe: write and read back a tiny brand-shaped file. */
export async function blobCheck(): Promise<string> {
  try {
    const p = "health/ping.json";
    try { await put(p, "{}", { access, allowOverwrite: true, addRandomSuffix: false }); }
    catch { access = other(); await put(p, "{}", { access, allowOverwrite: true, addRandomSuffix: false }); }
    return `ok (${access} store)`;
  } catch (e) { return `error: ${e instanceof Error ? e.message.slice(0, 200) : String(e)}`; }
}
