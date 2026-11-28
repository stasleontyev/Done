import "server-only";
import { get, put } from "@vercel/blob";
import { BriefSchema, type Brief } from "./brief";

// Server-side brand storage. Vercel Blob (private) in prod; in-memory fallback for local dev.
const mem = new Map<string, Brief>();
const blobOn = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const path = (id: string) => `brands/${id}.json`;

export async function putBrand(b: Brief) {
  mem.set(b.id, b);
  if (blobOn()) await put(path(b.id), JSON.stringify(b), { access: "private", allowOverwrite: true, contentType: "application/json", addRandomSuffix: false });
}

export async function getBrand(id: string): Promise<Brief | null> {
  if (blobOn()) {
    try {
      const r = await get(path(id), { access: "private", useCache: false });
      if (r && "stream" in r && r.stream) {
        const b = BriefSchema.parse(JSON.parse(await new Response(r.stream).text()));
        mem.set(id, b);
        return b;
      }
    } catch { /* fall through */ }
  }
  return mem.get(id) ?? null;
}
