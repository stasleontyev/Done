import { parse, type Font } from "opentype.js";

// Wordmarks are set in the direction's real display typeface and converted to outlines, never drawn by an image model.

const cache = new Map<string, Font>();

/** Downloads a Google Font as TTF (the CSS API serves TTF to simple user agents) and parses it. */
export async function loadFont(family: string, weights = [600, 500, 700, 400]): Promise<{ font: Font; weight: number } | null> {
  for (const w of weights) {
    const key = `${family}:${w}`;
    if (cache.has(key)) return { font: cache.get(key)!, weight: w };
    try {
      const css = await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}:wght@${w}`, { headers: { "User-Agent": "Wget/1.21" }, signal: AbortSignal.timeout(8000) });
      if (!css.ok) continue;
      const url = (await css.text()).match(/url\((https:[^)]+\.ttf)\)/)?.[1];
      if (!url) continue;
      const ttf = await fetch(url, { signal: AbortSignal.timeout(10000) });
      const font = parse(await ttf.arrayBuffer());
      cache.set(key, font);
      return { font, weight: w };
    } catch { /* try the next weight */ }
  }
  return null;
}

type Cmd = { type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number };
/** Glyph outline to SVG path data from the raw commands (opentype's getPath can emit NaN control points for some fonts). */
function glyphPath(g: { path?: { commands: Cmd[] } }, ox: number, base: number, k: number) {
  const X = (v = 0) => (ox + v * k).toFixed(2), Y = (v = 0) => (base - v * k).toFixed(2);
  return (g.path?.commands ?? []).map((c) => {
    if (c.type === "M" || c.type === "L") return `${c.type}${X(c.x)} ${Y(c.y)}`;
    if (c.type === "Q") return `Q${X(c.x1)} ${Y(c.y1)} ${X(c.x)} ${Y(c.y)}`;
    if (c.type === "C") return `C${X(c.x1)} ${Y(c.y1)} ${X(c.x2)} ${Y(c.y2)} ${X(c.x)} ${Y(c.y)}`;
    return c.type === "Z" ? "Z" : "";
  }).join("");
}

/** The name as outlined SVG paths. Tracking in em (negative tightens). Returns viewBox-ready geometry. */
export function wordmarkPath(font: Font, text: string, tracking = -0.02, size = 200) {
  const scale = size / font.unitsPerEm;
  let x = 0;
  const parts: string[] = [];
  let glyphs;
  try { glyphs = font.stringToGlyphs(text); } catch { glyphs = [...text].map((ch) => font.charToGlyph(ch)); } // some GSUB tables are unsupported
  glyphs.forEach((g, i) => {
    parts.push(glyphPath(g, x, size, scale));
    const kern = i < glyphs.length - 1 ? font.getKerningValue(g, glyphs[i + 1]) * scale : 0;
    x += (g.advanceWidth ?? 0) * scale + kern + tracking * size;
  });
  const asc = (font.ascender / font.unitsPerEm) * size, desc = (-font.descender / font.unitsPerEm) * size;
  const capTop = size - asc;
  return { d: parts.join(" "), width: Math.max(1, x - tracking * size), top: capTop, height: asc + desc };
}

/** Lockup SVG: optional mark (inner SVG markup + its viewBox) left of the wordmark, in one or two colours. */
export function lockupSvg(opts: { word: ReturnType<typeof wordmarkPath>; wordColor: string; mark?: { inner: string; vb: [number, number, number, number] }; pad?: number }) {
  const { word, wordColor, mark } = opts;
  const pad = opts.pad ?? 24;
  const h = word.height;
  const markSize = mark ? h * 0.95 : 0;
  const gap = mark ? h * 0.28 : 0;
  const W = pad * 2 + markSize + gap + word.width;
  const H = pad * 2 + h;
  const markG = mark ? `<g transform="translate(${pad},${pad + (h - markSize) / 2}) scale(${markSize / Math.max(mark.vb[2], mark.vb[3])}) translate(${-mark.vb[0]},${-mark.vb[1]})">${mark.inner}</g>` : "";
  const wordG = `<g transform="translate(${pad + markSize + gap},${pad - word.top})"><path d="${word.d}" fill="${wordColor}"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(1)}">${markG}${wordG}</svg>`;
}

/** Splits a traced mark SVG into its inner markup and viewBox, for embedding in a lockup. */
export function markParts(svg?: string): { inner: string; vb: [number, number, number, number] } | undefined {
  if (!svg) return;
  const vb = svg.match(/viewBox="([\d.\s-]+)"/)?.[1].trim().split(/\s+/).map(Number);
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  if (!vb || vb.length !== 4) return;
  return { inner, vb: vb as [number, number, number, number] };
}
