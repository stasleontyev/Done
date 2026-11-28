import type { Brief } from "./brief";
import { SLOP, auditSvg, contrast, deltaE } from "./validate";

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

// Platform limits (Publora / inklate post-check): characters and hashtags.
const LIMITS: Record<string, { chars: number; tags: number }> = {
  linkedin: { chars: 3000, tags: 5 }, x: { chars: 280, tags: 2 }, twitter: { chars: 280, tags: 2 }, instagram: { chars: 2200, tags: 30 },
  threads: { chars: 500, tags: 3 }, bluesky: { chars: 300, tags: 3 }, facebook: { chars: 63206, tags: 5 },
};

/** Exact checks (deterministic). The LLM judgment layer is added on top in /api/check. */
export function exactChecks(b: Brief, content: string, channel = "general"): Violation[] {
  const base = exactCore(b, content);
  const n = b.narratives.find((x) => x.id === b.selectedNarrativeId) ?? b.narratives[0];
  const out = [...base];
  const lower = content.toLowerCase();
  const trimmed = content.trim();
  const isSvg = /^<svg[\s>]/i.test(trimmed);
  const isHtml = !isSvg && /<(html|body|div|section|p|h1|button|img)\b/i.test(trimmed);
  if (isSvg) {
    for (const c of auditSvg(trimmed, n?.palette.map((p) => p.hex) ?? [])) if (c.level !== "pass" && c.level !== "tip") out.push({ ruleId: c.id, matrixCell: "values", severity: c.level === "warn" ? "warn" : "error", message: c.msg });
    return out;
  }
  if (isHtml) {
    if (/<img\b(?![^>]*\balt=)[^>]*>/i.test(trimmed)) out.push({ ruleId: "a11y-alt", matrixCell: "mores", severity: "error", message: "An image has no alt text; screen readers will skip it." });
    if (/<html\b(?![^>]*\blang=)/i.test(trimmed)) out.push({ ruleId: "a11y-lang", matrixCell: "mores", severity: "warn", message: "The page has no lang attribute." });
    if (/<button\b[^>]*>\s*<\/button>/i.test(trimmed)) out.push({ ruleId: "a11y-button", matrixCell: "mores", severity: "error", message: "A button has no label." });
    const fonts = [...trimmed.matchAll(/font-family\s*:\s*([^;"}]+)/gi)].map((m) => m[1].split(",")[0].replace(/['"]/g, "").trim());
    const brandFonts = [n?.fonts.display, n?.fonts.text].filter(Boolean).map((f) => f!.toLowerCase());
    for (const f of new Set(fonts)) if (!brandFonts.includes(f.toLowerCase()) && !/^(sans-serif|serif|monospace|system-ui|inherit|-apple-system)$/i.test(f)) out.push({ ruleId: "type-font", matrixCell: "values", severity: "error", message: `${f} is not a brand font (${n?.fonts.display} / ${n?.fonts.text}).`, excerpt: f });
    const pairs = [...trimmed.matchAll(/color\s*:\s*(#[0-9a-f]{3,6})[^}]*?background(?:-color)?\s*:\s*(#[0-9a-f]{3,6})/gi)];
    for (const m of pairs) { const c = contrast(m[1], m[2]); if (c < 4.5) out.push({ ruleId: "color-contrast", matrixCell: "values", severity: "error", message: `${m[1]} on ${m[2]} is ${c.toFixed(1)}:1, below WCAG AA.` }); }
    return out;
  }
  // Text
  for (const w of SLOP) if (lower.includes(w) && !BANNED.includes(w)) out.push({ ruleId: "voice-ai", matrixCell: "onlyness", severity: "warn", message: `“${w}” reads as machine-written.`, excerpt: w });
  const own = b.rules.find((r) => r.id === "voice-banned")?.text.replace(/^.*?:\s*/, "").split(/,\s*/).map((w) => w.replace(/\.$/, "").toLowerCase().trim()).filter((w) => w && !BANNED.includes(w)) ?? [];
  for (const w of own) if (lower.includes(w)) out.push({ ruleId: "voice-banned", matrixCell: "mores", severity: "error", message: `“${w}” is on ${b.name}'s banned list.`, excerpt: w });
  if (/—/.test(content)) out.push({ ruleId: "voice-dash", matrixCell: "values", severity: "warn", message: "Long dashes read as machine-written; use a full stop or a comma." });
  const long = content.split(/(?<=[.!?])\s+/).filter((x) => x.split(/\s+/).length > 30);
  if (long.length) out.push({ ruleId: "voice-long", matrixCell: "values", severity: "warn", message: `${long.length} sentence${long.length > 1 ? "s run" : " runs"} past 30 words.`, excerpt: long[0].slice(0, 80) });
  const passive = content.match(/\b(is|are|was|were|been|being|be)\s+\w+ed\s+by\b/gi) ?? [];
  if (passive.length) out.push({ ruleId: "voice-passive", matrixCell: "values", severity: "warn", message: "Passive voice hides who acts.", excerpt: passive[0] });
  const ex = (content.match(/!/g) ?? []).length;
  if (ex > 1) out.push({ ruleId: "voice-exclaim", matrixCell: "values", severity: "warn", message: `${ex} exclamation marks; we let the point carry itself.` });
  const lim = LIMITS[channel.toLowerCase().replace(/[^a-z]/g, "")];
  if (lim) {
    if (content.length > lim.chars) out.push({ ruleId: "channel-length", matrixCell: "aims", severity: "error", message: `${content.length} characters; ${channel} allows ${lim.chars}.` });
    const tags = (content.match(/#[\p{L}\d_]+/gu) ?? []).filter((t) => !/^#[0-9a-f]{3,6}$/i.test(t));
    if (tags.length > lim.tags) out.push({ ruleId: "channel-hashtags", matrixCell: "aims", severity: "warn", message: `${tags.length} hashtags; keep ${channel} to ${lim.tags} or fewer.` });
  }
  return out;
}

function exactCore(b: Brief, content: string): Violation[] {
  const n = b.narratives.find((x) => x.id === b.selectedNarrativeId) ?? b.narratives[0];
  const out: Violation[] = [];
  const lower = content.toLowerCase();
  for (const w of BANNED) if (lower.includes(w)) out.push({ ruleId: "voice-banned", matrixCell: "onlyness", severity: "error", message: `“${w}” is on the banned list: it makes us sound like everyone else.`, excerpt: w });
  const hexes = content.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) ?? [];
  for (const h of hexes) {
    const near = Math.min(...(n?.palette ?? []).map((p) => deltaE(h, p.hex)));
    if (near > 10) out.push({ ruleId: "color-palette", matrixCell: "values", severity: "error", message: `${h} is not a brand color.`, excerpt: h });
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
