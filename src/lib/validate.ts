import type { Brief, Narrative } from "./brief";
import { CYRILLIC, FONT_CATALOG } from "./fonts";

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

/** APCA-W3 lightness contrast (Lc), as in PickShade / coolors audits. Body text wants Lc 75+, large text 60+. */
export function apca(textHex: string, bgHex: string) {
  const Y = (h: string) => { const [r, g, b] = hexRgb(h).map((c) => c ** 2.4); let y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b; if (y < 0.022) y += (0.022 - y) ** 1.414; return y; };
  const t = Y(textHex), b = Y(bgHex);
  const sapc = b > t ? (b ** 0.56 - t ** 0.57) * 1.14 : (b ** 0.65 - t ** 0.62) * 1.14;
  if (Math.abs(sapc) < 0.1) return 0;
  return Math.round(Math.abs((sapc > 0 ? sapc - 0.027 : sapc + 0.027) * 100));
}

/** SVG mark audit (after logo-design-skill svg_audit, svglint and brand_preflight): structure, colours, small-size survival, centring. */
export function auditSvg(svg: string, palette: string[] = []): Check[] {
  const out: Check[] = [];
  const add = (c: Omit<Check, "area">) => out.push({ area: "Logo", by: "code", ...c });
  const t = svg.trim();
  if (!/^<svg[\s>]/i.test(t) || !/<\/svg>\s*$/i.test(t)) { add({ id: "logo-svg", level: "blocker", msg: "The mark is not a complete SVG." }); return out; }
  const vb = t.match(/viewBox="([-\d.\s,]+)"/i)?.[1].split(/[\s,]+/).map(Number);
  if (!vb || vb.length !== 4) add({ id: "logo-viewbox", level: "warn", msg: "No viewBox, so the mark won't scale cleanly." });
  const W = vb?.[2] || 100, H = vb?.[3] || 100, X0 = vb?.[0] || 0, Y0 = vb?.[1] || 0;
  if (/<text[\s>]/i.test(t)) add({ id: "logo-text", level: "warn", msg: "The mark contains live text; it will change with the viewer's fonts.", fix: "Use shapes only." });
  if (/<image[\s>]/i.test(t)) add({ id: "logo-raster", level: "critical", msg: "The mark embeds a raster image." });
  if (/Gradient/i.test(t)) add({ id: "logo-gradient", level: "tip", msg: "The mark uses a gradient; it won't survive one-colour use (stamps, favicons, embroidery)." });
  if (/<filter|<mask|<clipPath/i.test(t)) add({ id: "logo-effects", level: "tip", msg: "Filters or masks in the mark; many tools drop them on export." });
  const els = t.match(/<(path|circle|rect|ellipse|polygon|polyline|line)\b[^>]*>/gi) ?? [];
  const pathLen = (t.match(/\sd="([^"]*)"/gi) ?? []).join("").length;
  if (els.length > 8 || pathLen > 2400) add({ id: "logo-complex", level: "warn", msg: `The mark has ${els.length} shapes; at 16–24 px details will blur.`, fix: "Simplify to 1–4 bold shapes." });
  else add({ id: "logo-simple", level: "pass", msg: `${els.length} shape${els.length === 1 ? "" : "s"}, simple enough for a favicon.` });
  // bounding boxes of shapes we can measure exactly (absolute coordinates only)
  const num = (e: string, k: string) => Number(e.match(new RegExp(`\\s${k}="([-\\d.]+)"`))?.[1] ?? NaN);
  const boxes: [number, number, number, number][] = [];
  for (const e of els) {
    if (/^<circle/i.test(e)) { const r = num(e, "r"); boxes.push([num(e, "cx") - r, num(e, "cy") - r, num(e, "cx") + r, num(e, "cy") + r]); }
    else if (/^<ellipse/i.test(e)) { const rx = num(e, "rx"), ry = num(e, "ry"); boxes.push([num(e, "cx") - rx, num(e, "cy") - ry, num(e, "cx") + rx, num(e, "cy") + ry]); }
    else if (/^<rect/i.test(e)) { const x = num(e, "x") || 0, y = num(e, "y") || 0; boxes.push([x, y, x + num(e, "width"), y + num(e, "height")]); }
    else if (/^<path/i.test(e)) { const d = e.match(/\sd="([^"]*)"/)?.[1] ?? ""; if (!/[a-z]/.test(d.replace(/e-?\d/g, ""))) { const ns = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number); const xs = ns.filter((_, i) => i % 2 === 0), ys = ns.filter((_, i) => i % 2 === 1); if (xs.length && ys.length) boxes.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]); } }
  }
  const ok = boxes.filter((b) => b.every(Number.isFinite));
  const tiny = ok.filter(([a, b, c, d]) => Math.max(c - a, d - b) < 0.06 * Math.max(W, H));
  if (tiny.length) add({ id: "logo-tiny", level: "warn", msg: `${tiny.length} detail${tiny.length > 1 ? "s are" : " is"} smaller than one pixel at 16 px and will disappear.`, fix: "Enlarge or drop the smallest parts." });
  const strokes = [...t.matchAll(/stroke-width="([\d.]+)"/gi)].map((m) => Number(m[1]));
  if (strokes.some((w) => w < 0.04 * Math.max(W, H))) add({ id: "logo-hairline", level: "warn", msg: "Strokes thinner than 4% of the mark vanish at favicon size." });
  if (ok.length) {
    const [a, b, c, d] = [Math.min(...ok.map((x) => x[0])), Math.min(...ok.map((x) => x[1])), Math.max(...ok.map((x) => x[2])), Math.max(...ok.map((x) => x[3]))];
    const dx = Math.abs((a + c) / 2 - (X0 + W / 2)) / W, dy = Math.abs((b + d) / 2 - (Y0 + H / 2)) / H;
    if (dx > 0.08 || dy > 0.08) add({ id: "logo-centre", level: "tip", msg: "The mark sits off-centre in its box; app icons and avatars will look shifted." });
    if (Math.max(c - a, d - b) < 0.5 * Math.max(W, H)) add({ id: "logo-small", level: "tip", msg: "The mark fills less than half of its box; it will look small in avatars." });
  }
  const colors = [...new Set((t.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) ?? []).map((c) => c.toLowerCase()))];
  if (colors.length > 3) add({ id: "logo-colors", level: "warn", msg: `${colors.length} colours in the mark; strong marks work in one or two.` });
  const off = colors.filter((c) => palette.length && !palette.some((h) => deltaE(h, c) < 10) && chroma(c) > 12);
  if (off.length) add({ id: "logo-offpalette", level: "warn", msg: `The mark uses colours outside the palette: ${off.join(", ")}.` });
  return out;
}

/** Repairs what code can repair without taste: unreadable text colour, an accent too weak for buttons. Returns the palette and what changed. */
/* OKLCH, for chroma limits (Björn Ottosson's OKLab). */
const linOk = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const delin = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
export function toOklch(hex: string): [number, number, number] {
  const [r, g, b] = hexRgb(hex).map(linOk);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s2 = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s2, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s2, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s2;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}
export function fromOklch(L: number, C: number, h: number): string {
  const A = C * Math.cos(h), B = C * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s2 = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s2, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s2, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s2];
  return "#" + rgb.map((v) => Math.round(255 * Math.min(1, Math.max(0, delin(v)))).toString(16).padStart(2, "0")).join("").toUpperCase();
}
/** Chroma caps: neutrals stay near-neutral, the accent stays rich but not neon. */
export const CHROMA_CAP: Record<string, number> = { background: 0.09, surface: 0.1, text: 0.04, accent: 0.18 }; // tames neon, allows colour-led directions

export function repairPalette(n: Narrative): { palette: Narrative["palette"]; changes: string[] } {
  const pal = n.palette.map((p) => ({ ...p }));
  const changes: string[] = [];
  for (const p of pal) {
    const cap = CHROMA_CAP[p.role] ?? 0.16;
    if (!isHex(p.hex)) continue;
    const [L, C, h] = toOklch(p.hex);
    if (C > cap + 0.005) { const to = fromOklch(L, cap, h); changes.push(`${p.role} ${p.hex} → ${to}: calmer chroma`); p.hex = to; }
  }
  const get = (r: string) => pal.find((p) => p.role === r);
  const bg = get("background"), text = get("text"), accent = get("accent");
  if (bg && text && isHex(bg.hex) && isHex(text.hex) && contrast(text.hex, bg.hex) < 4.5) {
    const to = contrast("#111111", bg.hex) >= contrast("#FFFFFF", bg.hex) ? "#111111" : "#FFFFFF";
    changes.push(`text ${text.hex} → ${to} for AA contrast`); text.hex = to;
  }
  if (bg && accent && text && isHex(bg.hex) && isHex(accent.hex) && contrast(accent.hex, bg.hex) < 3) {
    const mix = (a: string, b: string, t: number) => "#" + hexRgb(a).map((x, i) => Math.round(255 * (x * (1 - t) + hexRgb(b)[i] * t)).toString(16).padStart(2, "0")).join("");
    for (let k = 1; k <= 8; k++) { const c = mix(accent.hex, text.hex, k * 0.08); if (contrast(c, bg.hex) >= 3) { changes.push(`accent ${accent.hex} → ${c} for 3:1 on background`); accent.hex = c.toUpperCase(); break; } }
  }
  return { palette: pal, changes };
}

/* ---------- text ---------- */
// Phrases that read as machine-written (stop-slop, slopbuster and our own list).
export const SLOP = [
  "unleash", "unlock", "elevate", "seamless", "game-changing", "game changer", "revolutionary", "cutting-edge", "next-level", "supercharge",
  "empower", "synergy", "leverage", "harness", "in today's", "fast-paced", "not just", "more than just", "it's not about", "boasts", "showcase", "vibrant", "crucial", "pivotal", "foster", "underscore", "meticulous", "dive into", "transformative", "nestled", "bustling", "ever-evolving", "delve", "tapestry", "testament to", "navigate the",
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
  if (bg && text && isHex(bg) && isHex(text)) {
    const lc = apca(text, bg);
    if (lc < 60) add({ id: "color-apca", area: "Color", level: "warn", msg: `APCA Lc ${lc}: body text will feel faint even though WCAG passes.`, fix: "Aim for Lc 75 for body text." });
    else if (lc < 75) add({ id: "color-apca", area: "Color", level: "tip", msg: `APCA Lc ${lc}: fine for headings and 18 px+, a little light for long reading.` });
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
    for (const c of auditSvg(svg, hexes)) add(c);
  }

  /* Typography */
  const cat = FONT_CATALOG as readonly string[];
  const missing = [n.fonts.display, n.fonts.text].filter((f) => !cat.includes(f));
  if (missing.length) add({ id: "type-catalog", area: "Typography", level: "critical", msg: `Not in the open-licence catalogue: ${missing.join(", ")}.`, fix: "Regenerate Typography." });
  else add({ id: "type-catalog", area: "Typography", level: "pass", msg: `${n.fonts.display} / ${n.fonts.text}, both open-licence.` });
  const ru = /[а-яё]/i.test([b.name, b.input.describe, b.draft?.purpose ?? ""].join(" "));
  const noCyr = [n.fonts.display, n.fonts.text].filter((f) => !CYRILLIC.has(f));
  if (ru && noCyr.length) add({ id: "type-cyrillic", area: "Typography", level: "warn", msg: `${noCyr.join(" and ")} ${noCyr.length > 1 ? "have" : "has"} no Cyrillic; Russian text will fall back to another font.` });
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
