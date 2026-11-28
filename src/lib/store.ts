"use client";
import type { Brief } from "./brief";

// Client-side persistence for the skeleton. Swapped for Supabase so MCP can read brands server-side.
const key = (id: string) => `done:brand:${id}`;

export function saveBrief(b: Brief) {
  localStorage.setItem(key(b.id), JSON.stringify(b));
}
export function loadBrief(id: string): Brief | null {
  const raw = localStorage.getItem(key(id));
  return raw ? (JSON.parse(raw) as Brief) : null;
}
