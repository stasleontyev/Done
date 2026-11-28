import type { Brief } from "./brief";

export type Violation = { ruleId: string; matrixCell?: string; message: string; excerpt?: string; severity: "error" | "warn" };
export type CheckResult = { score: number; violations: Violation[]; fixed?: string; needsHuman: boolean; summary: string };

const BANNED = ["revolutionary", "revolutionize", "game-changing", "game changer", "synergy", "synergies", "cutting-edge", "unleash", "disrupt"];

function hexToRgb(h: string) {
  const s = h.replace("#", "");
  const v = s.length === 3 ? s.split("").map((c) => c + c).join("") : s;
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
}
function dist(a: string, b: string) {
  const [x, y] = [hexToRgb(a), hexToRgb(b)];
  return Math.sqrt(x.reduce((s, v, i) => s + (v - y[i]) ** 2, 0));
}

/** Exact checks (deterministic). The LLM judgment layer is added on top in /api/check. */
export function exactChecks(b: Brief, content: string): Violation[] {
  const n = b.narratives.find((x) => x.id === b.selectedNarrativeId) ?? b.narratives[0];
  const out: Violation[] = [];
  const lower = content.toLowerCase();
  for (const w of BANNED) if (lower.includes(w)) out.push({ ruleId: "voice-banned", matrixCell: "onlyness", severity: "error", message: `“${w}” is on the banned list: it makes us sound like everyone else.`, excerpt: w });
  const hexes = content.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) ?? [];
  for (const h of hexes) {
    const near = Math.min(...(n?.palette ?? []).map((p) => dist(h, p.hex)));
    if (near > 40) out.push({ ruleId: "color-palette", matrixCell: "values", severity: "error", message: `${h} is not a brand color.`, excerpt: h });
  }
  return out;
}

export function fixExact(b: Brief, content: string): string {
  const n = b.narratives.find((x) => x.id === b.selectedNarrativeId) ?? b.narratives[0];
  const accent = n?.palette.find((p) => p.role === "accent")?.hex ?? "#000000";
  let s = content;
  for (const w of BANNED) s = s.replace(new RegExp(w, "gi"), "");
  s = s.replace(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g, (h) => (Math.min(...(n?.palette ?? []).map((p) => dist(h, p.hex))) > 40 ? accent : h));
  return s.replace(/[ \t]{2,}/g, " ").replace(/ ,/g, ",").trim();
}
