"use client";
import type { Brief } from "./brief";
import { syncLibrary } from "./library";

// localStorage for instant UI; mirrored to the server so MCP and shared links can read the brand.
const key = (id: string) => `done:brand:${id}`;

export function saveBrief(input: Brief): Brief {
  const b = input.narratives.length || input.matrix ? syncLibrary(input) : input; // index every generated asset
  localStorage.setItem(key(b.id), JSON.stringify(b));
  if (b.narratives.length) {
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
