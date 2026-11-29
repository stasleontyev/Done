import sharp, { type OverlayOptions } from "sharp";
import type { Brief, Narrative } from "../brief";
import { fetchRefs, imageFrom, storeFile } from "./media";
import { frameCopy } from "./llm";
import { loadFont, lockupSvg, markParts, wordmarkPath } from "./wordmark";
import { SPECS, type Frame } from "./specs";
import { imagePrompt } from "./context";
import { PHOTO_CRAFT } from "./craft";

// Spec'd image assets: exact frame sizes and counts, a text-free visual from the image model (fed with the brand's own
// photo and mockups), then headline and logo rendered on top in the brand's real fonts. No text is ever drawn by the model.

const role = (n: Narrative, r: string, d: string) => n.palette.find((p) => p.role === r)?.hex ?? d;
const aspectOf = (f: Frame): "1:1" | "16:9" | "9:16" | "4:3" | "3:4" => {
  const r = f.w / f.h;
  return r > 1.5 ? "16:9" : r > 1.15 ? "4:3" : r > 0.87 ? "1:1" : r > 0.65 ? "3:4" : "9:16";
};

/** Greedy line wrap measured with the real font. */
function wrap(font: Parameters<typeof wordmarkPath>[0], text: string, size: number, maxW: number, maxLines = 3) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (cur && wordmarkPath(font, t, -0.01, size).width > maxW) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

/** Text block as outlined paths at (x, y top), returns svg and height used. */
function textBlock(font: Parameters<typeof wordmarkPath>[0], text: string, size: number, x: number, y: number, maxW: number, color: string, lh = 1.08, align: "left" | "center" = "left") {
  const lines = wrap(font, text, size, maxW);
  const parts = lines.map((l, i) => {
    const p = wordmarkPath(font, l, -0.01, size);
    const dx = align === "center" ? x + (maxW - p.width) / 2 : x;
    return `<g transform="translate(${dx.toFixed(1)},${(y + i * size * lh - size * 0.22).toFixed(1)})"><path d="${p.d}" fill="${color}"/></g>`;
  });
  return { svg: parts.join(""), h: lines.length * size * lh };
}

/** The brand lockup recoloured and placed into a box (x, y, width), as an <svg> element. */
function placeLogo(lockup: string, x: number, y: number, w: number, color?: string) {
  const vb = lockup.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 100 30";
  const [, , vw, vh] = vb.split(/\s+/).map(Number);
  let inner = lockup.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  if (color) inner = inner.replace(/fill="#[0-9a-fA-F]{3,8}"/g, `fill="${color}"`);
  const h = (w * vh) / vw;
  return { svg: `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${vb}">${inner}</svg>`, h };
}

export async function composeAsset(b: Brief, n: Narrative, id: string, name: string, note?: string): Promise<{ urls: { url: string; label: string }[]; model: string }> {
  const spec = SPECS[id];
  const [display, text] = await Promise.all([loadFont(n.fonts.display), loadFont(n.fonts.text)]);
  const df = display ?? (await loadFont("Inter"));
  if (!df) throw new Error("Brand font could not be loaded.");
  const tf = text ?? df;
  const bg = role(n, "background", "#ffffff"), fg = role(n, "text", "#111111"), accent = role(n, "accent", "#111111"), surface = role(n, "surface", "#eeeeee");
  const lockup = n.lockupSvg ?? lockupSvg({ word: wordmarkPath(df.font, b.name), wordColor: fg, mark: markParts(n.markSvg) });

  const composed = spec.layout === "poster" || spec.layout === "store" || spec.layout === "slide";
  const copy = composed ? await frameCopy(b, n, name, spec.frames.map((f) => f.label), note) : [];
  // The brand's own imagery steers the visuals: its photo and mockups, never generic stock. Scenes also get the real logo.
  const likedPhotos = (b.input.styleRefs ?? []).filter((r) => r.kind === "photo").map((r) => r.url);
  const imagery = spec.visual === "none" ? [] : await fetchRefs([n.photo, ...(spec.visual === "photo" ? likedPhotos.slice(0, 2) : []), ...(n.mockups ?? []).map((m) => m.url)].filter((u): u is string => !!u && u.startsWith("https://")), 3);
  const logoPng = spec.layout === "scene" ? await sharp(Buffer.from(lockup.replace("<svg ", '<svg width="1600" '))).flatten({ background: "#ffffff" }).png().toBuffer().catch(() => null) : null;
  const refs = logoPng ? [{ data: new Uint8Array(logoPng), mediaType: "image/png" }, ...imagery] : imagery;
  const DRAW: Record<string, (c?: { headline: string; sub?: string }) => { draw: string; composition: string }> = {
    ui: (c) => ({ draw: `One mobile app screen of ${b.name}, flat UI seen straight on, no phone frame, no hands, that shows: ${c?.headline ?? "the main feature"}. Real-looking product UI built from cards, lists, imagery and icons in the brand palette.`, composition: "Full-bleed screen, clear hierarchy, one focal element, generous spacing, 8 px grid." }),
    photo: (c) => ({ draw: `An editorial brand photograph that expresses: ${c?.headline ?? n.bigIdea}. Subjects, places and objects from the brand's world (${(n.keywords ?? []).slice(0, 5).join(", ")}).`, composition: `One clear subject, calm negative space in the upper third for a headline added later.\n${PHOTO_CRAFT}` }),
    art: () => ({ draw: `A spot illustration from the brand's world (${(n.keywords ?? []).slice(0, 5).join(", ")}), drawn in one consistent flat style that follows the design philosophy.`, composition: "Centred object on the brand background colour, 2 to 4 palette colours, simple shapes, generous margin." }),
    scene: () => ({ draw: `${spec.brief} Photorealistic, the attached logo applied correctly on every branded surface.`, composition: `Product-photography framing, believable materials and print, nothing cut off.\n${PHOTO_CRAFT}` }),
  };
  let model = "font render";

  const out: { url: string; label: string }[] = [];
  const stamp = Date.now();
  await Promise.all(spec.frames.map(async (f, i) => {
    const W = f.w, H = f.h, m = Math.round(Math.min(W, H) * 0.07);
    const layers: OverlayOptions[] = [];
    let svg = "";
    const c = copy[i];

    if (spec.layout === "card") {
      svg = i === 0
        ? `<rect width="${W}" height="${H}" fill="${accent}"/>${placeLogo(lockup, W * 0.2, H * 0.5 - (W * 0.6 * 0.3) / 2, W * 0.6, "#ffffff").svg}`
        : `<rect width="${W}" height="${H}" fill="${bg}"/>${placeLogo(lockup, m, m, W * 0.32).svg}${textBlock(tf.font, "Your Name", H * 0.075, m, H * 0.58, W - 2 * m, fg).svg}${textBlock(tf.font, "Role · hello@" + b.name.toLowerCase().replace(/[^a-z0-9]/g, "") + ".com", H * 0.05, m, H * 0.7, W - 2 * m, fg).svg}`;
    } else {
      // Visual area and the text-free image
      const vis = spec.layout === "store" ? { x: m * 1.4, y: H * 0.36, w: W - m * 2.8, h: H * 0.6 } : { x: 0, y: 0, w: W, h: H };
      if (spec.visual !== "none") {
        const v = DRAW[spec.visual](c);
        const prompt = imagePrompt(b, n, { asset: `${name}, ${f.label}`, brief: spec.brief + (note ? ` Client note: ${note}` : ""), frame: `${f.w} × ${f.h} px`, draw: v.draw, composition: v.composition, text: spec.layout === "scene" ? "logo-only" : "none" });
        const img = await imageFrom(prompt, refs, aspectOf(spec.layout === "store" ? { w: vis.w, h: vis.h, label: "" } : f)).catch(() => null);
        if (img) {
          model = img.model;
          const r = Math.round(spec.layout === "store" ? W * 0.06 : 0);
          let pic = sharp(Buffer.from(img.bytes)).resize(Math.round(vis.w), Math.round(vis.h), { fit: "cover" });
          if (r) pic = pic.composite([{ input: Buffer.from(`<svg width="${Math.round(vis.w)}" height="${Math.round(vis.h)}"><rect width="100%" height="100%" rx="${r}" ry="${r}"/></svg>`), blend: "dest-in" }]);
          layers.push({ input: await pic.png().toBuffer(), left: Math.round(vis.x), top: Math.round(vis.y) });
        }
      }
      if (!composed) {
        if (!layers.length) throw new Error("The image model did not return an image. Try again.");
        const png0 = await sharp({ create: { width: W, height: H, channels: 4, background: bg } }).composite(layers).png().toBuffer();
        out[i] = { url: await storeFile(`catalog/${b.id}-${id}-${stamp}-${i}`, new Uint8Array(png0), "image/png"), label: f.label };
        return;
      }
      const base = spec.layout === "store" ? `<rect width="${W}" height="${H}" fill="${i % 2 ? surface : bg}"/>` : "";
      const scrim = spec.layout !== "store" ? `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg}" stop-opacity=".92"/><stop offset=".55" stop-color="${bg}" stop-opacity="0"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#s)"/>` : "";
      const hs = spec.layout === "store" ? W * 0.085 : Math.min(W, H) * (W < 400 ? 0.12 : 0.085);
      const head = textBlock(df.font, c?.headline ?? n.tagline, hs, m, spec.layout === "store" ? H * 0.08 : m * 1.2, W - 2 * m, fg);
      const sub = c?.sub && W >= 600 ? textBlock(tf.font, c.sub, hs * 0.42, m, (spec.layout === "store" ? H * 0.08 : m * 1.2) + head.h + hs * 0.3, W - 2 * m, fg, 1.3) : { svg: "" };
      const logoW = Math.min(W * 0.28, 360);
      const logo = spec.layout === "store" ? { svg: "" } : placeLogo(lockup, m, H - m - logoW * 0.3, logoW);
      svg = `${scrim}${head.svg}${sub.svg}${logo.svg}`;
      if (base) layers.unshift({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${base}</svg>`), left: 0, top: 0 });
    }
    layers.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg}</svg>`), left: 0, top: 0 });
    const png = await sharp({ create: { width: W, height: H, channels: 4, background: bg } }).composite(layers).png().toBuffer();
    out[i] = { url: await storeFile(`catalog/${b.id}-${id}-${stamp}-${i}`, new Uint8Array(png), "image/png"), label: f.label };
  }));
  return { urls: out, model: model === "font render" ? "Rendered in your brand fonts" : `${model} + brand fonts` };
}

/**
 * Website mockup without a photo of a laptop: a clean browser window (minimal-mockup style) holding the brand's homepage,
 * laid out in code with the real logo, fonts and palette. Only the hero image comes from the model, steered by the
 * founder's liked website and photo references.
 */
export async function websiteScreen(b: Brief, n: Narrative): Promise<{ bytes: Uint8Array; model: string }> {
  const [display, text] = await Promise.all([loadFont(n.fonts.display), loadFont(n.fonts.text)]);
  const df = display ?? (await loadFont("Inter"));
  if (!df) throw new Error("Brand font could not be loaded.");
  const tf = text ?? df;
  const bg = role(n, "background", "#ffffff"), fg = role(n, "text", "#111111"), accent = role(n, "accent", "#111111"), surface = role(n, "surface", "#eeeeee");
  const lockup = n.lockupSvg ?? lockupSvg({ word: wordmarkPath(df.font, b.name), wordColor: fg, mark: markParts(n.markSvg) });
  const liked = (k: string) => (b.input.styleRefs ?? []).filter((r) => r.kind === k).map((r) => r.url);
  const refs = await fetchRefs([...liked("website").slice(0, 2), ...liked("photo").slice(0, 1), n.photo].filter((u): u is string => !!u && u.startsWith("https://")), 3);

  const W = 2400, H = 1560, win = { x: 200, y: 150, w: 2000, h: 1260 }, bar = 56;
  const site = { x: win.x, y: win.y + bar, w: win.w, h: win.h - bar };
  const hero = { x: site.x + site.w * 0.52, y: site.y + 150, w: site.w * 0.44, h: site.h - 230 };
  let model = "layout";
  const layers: OverlayOptions[] = [];
  const img = await imageFrom(imagePrompt(b, n, {
    asset: "website hero image", brief: "The hero image on the homepage, next to the headline.", frame: "4:3, cropped to the hero column",
    draw: `The single most telling image of ${b.name}'s world (${(n.keywords ?? []).slice(0, 5).join(", ")}): ${n.bigIdea}`,
    composition: `One subject, calm background, editorial crop. The attached website references set the art direction (photography vs. product, colour, density); follow their spirit, never copy.\n${PHOTO_CRAFT}`,
    text: "none",
  }), refs, "3:4").catch(() => null);
  if (img) {
    model = img.model;
    const r = 18;
    const pic = await sharp(Buffer.from(img.bytes)).resize(Math.round(hero.w), Math.round(hero.h), { fit: "cover" })
      .composite([{ input: Buffer.from(`<svg width="${Math.round(hero.w)}" height="${Math.round(hero.h)}"><rect width="100%" height="100%" rx="${r}" ry="${r}"/></svg>`), blend: "dest-in" }]).png().toBuffer();
    layers.push({ input: pic, left: Math.round(hero.x), top: Math.round(hero.y) });
  }
  const pad = 90;
  const logo = placeLogo(lockup, site.x + pad, site.y + 38, 260);
  const head = textBlock(df.font, n.tagline, 104, site.x + pad, site.y + 330, site.w * 0.42, fg, 1.02);
  const sub = textBlock(tf.font, n.bigIdea, 30, site.x + pad, site.y + 330 + head.h + 40, site.w * 0.38, fg, 1.45);
  const ctaY = site.y + 330 + head.h + 40 + sub.h + 50;
  const cta = textBlock(tf.font, "Get started", 28, site.x + pad + 36, ctaY + 22, 400, "#ffffff");
  const links = [0, 1, 2].map((i) => `<rect x="${site.x + site.w - 620 + i * 140}" y="${site.y + 62}" width="96" height="14" rx="7" fill="${fg}" opacity=".25"/>`).join("");
  const frame = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="40" stdDeviation="50" flood-color="#000" flood-opacity=".18"/></filter>
<linearGradient id="bgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eeedea"/><stop offset="1" stop-color="#dedcd7"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#bgr)"/>
<rect x="${win.x}" y="${win.y}" width="${win.w}" height="${win.h}" rx="22" fill="${bg}" filter="url(#sh)"/>
<path d="M${win.x} ${win.y + 22}a22 22 0 0 1 22-22h${win.w - 44}a22 22 0 0 1 22 22v${bar - 22}h-${win.w}z" fill="#f4f4f2"/>
${[0, 1, 2].map((i) => `<circle cx="${win.x + 34 + i * 26}" cy="${win.y + bar / 2}" r="7" fill="#d4d3cf"/>`).join("")}
<rect x="${win.x + win.w / 2 - 260}" y="${win.y + 14}" width="520" height="28" rx="14" fill="#e8e7e3"/>
<rect x="${site.x}" y="${site.y + site.h - 90}" width="${site.w}" height="90" fill="${surface}"/>
</svg>`;
  const over = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${logo.svg}${links}
<rect x="${site.x + site.w - 200}" y="${site.y + 44}" width="120" height="48" rx="24" fill="${accent}"/>
${head.svg}${sub.svg}<rect x="${site.x + pad}" y="${ctaY}" width="${Math.max(220, 36 * 2 + 160)}" height="72" rx="36" fill="${accent}"/>${cta.svg}</svg>`;
  const png = await sharp(Buffer.from(frame)).composite([...layers, { input: Buffer.from(over), left: 0, top: 0 }]).png().toBuffer();
  return { bytes: new Uint8Array(png), model: `${model} + brand fonts` };
}
