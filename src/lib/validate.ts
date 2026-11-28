import type { Brief, Narrative } from "./brief";
import { FONT_CATALOG } from "./fonts";

// Post-generation checks for a direction. Everything measurable is checked in code (colours, contrast, SVG, lengths);
// taste and meaning go to the vision/LLM judge (/api/validate). Scoring follows the design-auditor convention:
// start at 100, blocker −12, critical −8, warning −4, tip −1. Client-safe: no model calls here.

export type Level = "pass" | "tip" | "warn" | "critical" | "blocker";
export type Check = { id: string; area: "Color" | "Logo" | "Typography" | "Voice" | "Strategy" | "Imagery" | "Sound"; level: Level; msg: string; fix?: string; by?: "code" | "judge" };
export type Report = { score: number; checks: Check[]; needsHuman: boolean; at: string; judged?: boolean };

const PENALTY: Record<Level, number> = { pass: 0, tip: 1, warn: 4, critical: 8, blocker: 12 };

/* ---------- colour maths ---------- */
const hexRgb = (hex: string) => {
  const v = hex.replace("#", "").trim();
  const f = v.length === 3 ? v.split("").map((c) => c + c).join("") : v.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255) as [number, number, number];
};
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (hex: string) => { const [r, g, b] = hexRgb(hex).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

function lab(hex: string): [number, number, number] {
  const [r, g, b] = hexRgb(hex).map(lin);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
/** CIE76 distance; good enough to tell "same colour" from "different colour". */
export const deltaE = (a: string, b: string) => { const [p, q] = [lab(a), lab(b)]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const chroma = (hex: string) => { const [, a, b] = lab(hex); return Math.hypot(a, b); };
/** Deuteranopia simulation (Viénot 1999), returns hex. */
function deutan(hex: string) {
  const [r, g, b] = hexRgb(hex).map(lin);
  const R = 0.29275 * r + 0.70725 * g, G = 0.29275 * r + 0.70725 * g, B = -0.02234 * r + 0.02234 * g + b;
  const enc = (c: number) => Math.round(255 * Math.max(0, Math.min(1, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
  return "#" + [R, G, B].map((c) => enc(c).toString(16).padStart(2, "0")).join("");
}
const isHex = (h?: string) => !!h && /^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h.trim());

/* ---------- text ---------- */
// Phrases that read as machine-written (stop-slop, slopbuster and our own list).
export const SLOP = [
  "unleash", "unlock", "elevate", "seamless", "game-changing", "game changer", "revolutionary", "cutting-edge", "next-level", "supercharge",
  "empower", "synergy", "leverage", "harness", "in today's", "fast-paced", "ever-evolving", "delve", "tapestry", "testament to", "navigate the",
  "at the intersection", "whether you're", "look no further", "embark", "journey", "realm", "landscape of", "redefine", "reimagine", "robust", "holistic",
];
const words = (s?: string) => (s ?? "").trim().split(/\s+/).filter(Boolean).length;
const slopIn = (s: string) => SLOP.filter((p) => s.toLowerCase().includes(p));
const CELLS = ["identity", "aims", "mores", "purpose", "onlyness", "values"];

export function checkDirection(b: Brief, n: Narrative): Report {
  const out: Check[] = [];
  const add = (c: Check) => out.push({ by: "code", ...c });
  const by = (role: string) => n.palette.find((p) => p.role === role)?.hex;
  const bg = by("background"), text = by("text"), accent = by("accent"), surface = by("surface");

  /* Colour */
  const bad = n.palette.filter((p) => !isHex(p.hex));
  if (bad.length) add({ id: "color-hex", area: "Color", level: "blocker", msg: `Not a valid colour: ${bad.map((p) => p.hex).join(", ")}.`, fix: "Regenerate Color." });
  if (!bg || !text || !accent || !surface) add({ id: "color-roles", area: "Color", level: "critical", msg: "The palette is missing a role (accent, background, surface or text).", fix: "Regenerate Color." });
  if (bg && text && isHex(bg) && isHex(text)) {
    const c = contrast(text, bg);
    add(c >= 7 ? { id: "color-text", area: "Color", level: "pass", msg: `Text on background ${c.toFixed(1)}:1, passes AAA.` }
      : c >= 4.5 ? { id: "color-text", area: "Color", level: "pass", msg: `Text on background ${c.toFixed(1)}:1, passes AA.` }
      : { id: "color-text", area: "Color", level: "blocker", msg: `Text on background is ${c.toFixed(1)}:1, below the 4.5:1 that WCAG AA requires.`, fix: "Darken text or lighten background." });
  }
  if (accent && bg && isHex(accent) && isHex(bg)) {
    const c = contrast(accent, bg);
    add(c >= 3 ? { id: "color-accent", area: "Color", level: "pass", msg: `Accent on background ${c.toFixed(1)}:1, works for buttons and icons.` }
      : { id: "color-accent", area: "Color", level: "warn", msg: `Accent on background is only ${c.toFixed(1)}:1; buttons and icons need 3:1.`, fix: "Use the accent as a fill with text on it, or deepen it." });
    if (chroma(accent) < 18) add({ id: "color-accent-chroma", area: "Color", level: "tip", msg: "The accent is close to grey, so it may not read as an accent." });
    if (contrast(deutan(accent), deutan(bg)) < 2 && c >= 3) add({ id: "color-deutan", area: "Color", level: "warn", msg: "For colour-blind viewers (deuteranopia) accent and background nearly merge." });
  }
  const hexes = n.palette.map((p) => p.hex).filter(isHex);
  for (let i = 0; i < hexes.length; i++) for (let j = i + 1; j < hexes.length; j++) {
    if (deltaE(hexes[i], hexes[j]) < 6) add({ id: `color-same-${i}${j}`, area: "Color", level: "warn", msg: `${n.palette[i].name} and ${n.palette[j].name} look almost the same (ΔE ${deltaE(hexes[i], hexes[j]).toFixed(1)}).`, fix: "Give each role a clearly different colour." });
  }

  /* Logo */
  const svg = n.markSvg ?? "";
  if (!svg) add({ id: "logo-missing", area: "Logo", level: "critical", msg: "No mark yet.", fix: "Regenerate Logo." });
  else {
    if (!/^<svg[\s>]/i.test(svg.trim()) || !/<\/svg>\s*$/i.test(svg.trim())) add({ id: "logo-svg", area: "Logo", level: "blocker", msg: "The mark is not a complete SVG." });
    if (/<text[\s>]/i.test(svg)) add({ id: "logo-text", area: "Logo", level: "warn", msg: "The mark contains live text; it will change with the viewer's fonts.", fix: "Use shapes only." });
    if (/<image[\s>]/i.test(svg)) add({ id: "logo-raster", area: "Logo", level: "critical", msg: "The mark embeds a raster image." });
    if (/Gradient/i.test(svg)) add({ id: "logo-gradient", area: "Logo", level: "tip", msg: "The mark uses a gradient; it won't survive one-colour use (stamps, favicons, embroidery)." });
    const shapes = (svg.match(/<(path|circle|rect|ellipse|polygon|polyline|line)\b/gi) ?? []).length;
    const pathLen = (svg.match(/\sd="([^"]*)"/gi) ?? []).join("").length;
    if (shapes > 8 || pathLen > 2400) add({ id: "logo-complex", area: "Logo", level: "warn", msg: `The mark has ${shapes} shapes; at 16–24 px details will blur.`, fix: "Simplify to 1–4 bold shapes." });
    else add({ id: "logo-simple", area: "Logo", level: "pass", msg: `${shapes} shape${shapes === 1 ? "" : "s"}, reads at small sizes.` });
    const colors = [...new Set((svg.match(/#[0-9a-f]{3,6}\b/gi) ?? []).map((c) => c.toLowerCase()))];
    const off = colors.filter((c) => !hexes.some((h) => deltaE(h, c) < 10) && chroma(c) > 12);
    if (off.length) add({ id: "logo-offpalette", area: "Logo", level: "warn", msg: `The mark uses colours outside the palette: ${off.join(", ")}.` });
  }

  /* Typography */
  const cat = FONT_CATALOG as readonly string[];
  const missing = [n.fonts.display, n.fonts.text].filter((f) => !cat.includes(f));
  if (missing.length) add({ id: "type-catalog", area: "Typography", level: "critical", msg: `Not in the open-licence catalogue: ${missing.join(", ")}.`, fix: "Regenerate Typography." });
  else add({ id: "type-catalog", area: "Typography", level: "pass", msg: `${n.fonts.display} / ${n.fonts.text}, both open-licence.` });
  if (n.fonts.display === n.fonts.text) add({ id: "type-pair", area: "Typography", level: "tip", msg: "Display and text are the same family; make sure weights do the contrast." });

  /* Voice */
  const tw = words(n.tagline);
  add(tw <= 6 ? { id: "voice-tagline", area: "Voice", level: "pass", msg: `Tagline is ${tw} words.` } : { id: "voice-tagline", area: "Voice", level: "warn", msg: `Tagline is ${tw} words; keep it to 6.` });
  const copy = [n.tagline, n.bigIdea, n.story, n.howWeSpeak, n.howWeLook, n.howWeAct].join(" ");
  const slop = slopIn(copy);
  if (slop.length) add({ id: "voice-slop", area: "Voice", level: "critical", msg: `Machine-sounding words: ${slop.join(", ")}.`, fix: "Regenerate Overview or rewrite these lines." });
  const banned = b.rules.find((r) => r.id === "voice-banned")?.text.replace(/^.*?:\s*/, "").split(/,\s*/).map((w) => w.replace(/\.$/, "").toLowerCase().trim()).filter(Boolean) ?? [];
  const hit = banned.filter((w) => copy.toLowerCase().includes(w));
  if (hit.length) add({ id: "voice-banned", area: "Voice", level: "blocker", msg: `Uses the brand's own banned words: ${hit.join(", ")}.` });
  if (/—/.test(copy)) add({ id: "voice-dash", area: "Voice", level: "tip", msg: "Long dashes read as machine-written; use full stops or commas." });
  if (!slop.length && !hit.length) add({ id: "voice-clean", area: "Voice", level: "pass", msg: "No banned or machine-sounding words." });

  /* Strategy */
  if (n.values.length !== 5) add({ id: "strategy-values", area: "Strategy", level: "warn", msg: `${n.values.length} values; the method asks for 5.` });
  const kw = n.keywords?.length ?? 0;
  if (kw < 5 || kw > 8) add({ id: "strategy-keywords", area: "Strategy", level: "tip", msg: `${kw} keywords; aim for 5–8.` });
  add(CELLS.some((c) => n.why.toLowerCase().includes(c))
    ? { id: "strategy-why", area: "Strategy", level: "pass", msg: "The direction names the matrix cell it grows from." }
    : { id: "strategy-why", area: "Strategy", level: "warn", msg: "The direction doesn't say which matrix cell it grows from." });
  const nm = b.name.toLowerCase();
  const clash = (b.draft?.chosenReferences ?? []).find((r) => r.name.toLowerCase() === nm);
  if (clash) add({ id: "strategy-name", area: "Strategy", level: "blocker", msg: `The name matches a kindred brand: ${clash.name}.` });

  /* Imagery and sound: presence only; quality goes to the judge */
  if (n.photo && !/^(https:\/\/|data:image\/)/.test(n.photo)) add({ id: "image-url", area: "Imagery", level: "warn", msg: "The atmosphere photo link is broken." });
  const logos = (n.sounds ?? []).filter((s) => s.kind === "logo");
  if (n.sounds && !logos.length) add({ id: "sound-logo", area: "Sound", level: "warn", msg: "UI sounds exist but no sound logo came back." });

  const score = Math.max(0, 100 - out.reduce((s, c) => s + PENALTY[c.level], 0));
  return { score, checks: out, needsHuman: out.some((c) => c.level === "blocker") || score < 60, at: new Date().toISOString() };
}

export function mergeJudge(r: Report, judged: Check[]): Report {
  const checks = [...r.checks.filter((c) => c.by !== "judge"), ...judged.map((c) => ({ ...c, by: "judge" as const }))];
  const score = Math.max(0, 100 - checks.reduce((s, c) => s + PENALTY[c.level], 0));
  return { ...r, checks, score, judged: true, needsHuman: checks.some((c) => c.level === "blocker") || score < 60, at: new Date().toISOString() };
}
