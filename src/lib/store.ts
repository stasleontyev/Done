"use client";
import type { Brief } from "./brief";
import { syncLibrary } from "./library";

// localStorage for instant UI; mirrored to the server so MCP and shared links can read the brand.
const key = (id: string) => `done:brand:${id}`;

/** Drops inline data: URLs (large images or audio that never reached Blob) so a brand fits in localStorage. */
function slim(b: Brief): Brief {
  return JSON.parse(JSON.stringify(b, (_k, v) => (typeof v === "string" && v.startsWith("data:") && v.length > 2000 ? undefined : v))) as Brief;
}

/** What goes over the wire to the engine: no inline images (persona photos etc.), no asset library. Vercel caps request bodies at 4.5 MB. */
export function wire(b: Brief): Brief {
  return { ...slim(b), library: undefined, judged: undefined };
}

/** Puts back what wire() left out (inline photos) when a server reply replaces the local brand. */
export function rehydrate(next: Brief, local: Brief | null): Brief {
  if (!local) return next;
  const photo = (name: string) => local.personas.find((p) => p.name === name)?.photo ?? local.draft?.chosenAudiences.find((p) => p.name === name)?.photo;
  return {
    ...next,
    personas: next.personas.map((p) => (p.photo ? p : { ...p, photo: photo(p.name) })),
    draft: next.draft && { ...next.draft, chosenAudiences: next.draft.chosenAudiences.map((p) => (p.photo ? p : { ...p, photo: photo(p.name) })), audiences: next.draft.audiences.map((p) => (p.photo ? p : { ...p, photo: photo(p.name) })) },
  };
}

export function saveBrief(input: Brief): Brief {
  const b = input.narratives.length || input.matrix ? syncLibrary(input) : input; // index every generated asset
  try {
    localStorage.setItem(key(b.id), JSON.stringify(b));
  } catch {
    // Quota: retry without inline media, then without the asset library (it is rebuilt from the brand on the next save).
    try { localStorage.setItem(key(b.id), JSON.stringify(slim(b))); }
    catch { try { localStorage.setItem(key(b.id), JSON.stringify({ ...slim(b), library: [] })); } catch (e) { console.error("saveBrief: localStorage full", e); } }
  }
  if (b.narratives.length || b.matrix) {
    fetch(`/api/brands/${b.id}`, { method: "PUT", body: JSON.stringify(b) }).catch(() => {});
  }
  return b;
}
export function loadBrief(id: string): Brief | null {
  const raw = localStorage.getItem(key(id));
  return raw ? (JSON.parse(raw) as Brief) : null;
}
export async function fetchBrief(id: string): Promise<Brief | null> {
  const r = await fetch(`/api/brands/${id}`);
  if (!r.ok) return null;
  const b = (await r.json()) as Brief;
  localStorage.setItem(key(id), JSON.stringify(b));
  return b;
}

/** /generate with a fresh run id: the page instance can be reused across navigations, the id starts a clean run. */
export const generateUrl = (id: string) => `/b/${id}/generate?run=${Date.now()}`;
