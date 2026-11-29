import type { Brief, Narrative } from "../brief";
import { loadFont, lockupSvg, markParts, wordmarkPath } from "./wordmark";

// Logo motion without a video model: an animated SVG built from the direction's lockup.
// The mark settles in, the wordmark wipes on, then a calm hold; loops. Used when Veo is not available on the key.

const role = (n: Narrative, r: string, d: string) => n.palette.find((p) => p.role === r)?.hex ?? d;

export async function logoMotionSvg(b: Brief, n: Narrative, seconds = 4): Promise<string> {
  let lockup = n.lockupSvg;
  if (!lockup) {
    const f = (await loadFont(n.fonts.display)) ?? (await loadFont("Inter"));
    if (f) lockup = lockupSvg({ word: wordmarkPath(f.font, b.name), wordColor: role(n, "text", "#111"), mark: markParts(n.markSvg) });
  }
  const bg = role(n, "background", "#ffffff");
  const accent = role(n, "accent", "#111111");
  const T = Math.max(3, seconds);
  // Lockup: <svg viewBox>[<g mark>]<g word></svg>. Tag groups so CSS can stage them.
  const inner = (lockup ?? "").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const vb = (lockup ?? "").match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 800 240";
  const [, , w, h] = vb.split(/\s+/).map(Number);
  const groups = inner.match(/<g [^>]*>[\s\S]*?<\/g>(?=<g |$)/g) ?? [inner];
  const staged = groups.length > 1 ? `<g class="m">${groups.slice(0, -1).join("")}</g><g class="w">${groups.at(-1)}</g>` : `<g class="w">${groups[0]}</g>`;
  const W = 1600, H = 900, s = Math.min((W * 0.6) / w, (H * 0.35) / h);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
<style>
.m{transform-box:fill-box;transform-origin:center;animation:m ${T}s cubic-bezier(.2,.8,.2,1) infinite}
.w{opacity:0;animation:w ${T}s cubic-bezier(.2,.8,.2,1) infinite}
.l{transform-box:fill-box;transform-origin:left;animation:l ${T}s cubic-bezier(.6,0,.2,1) infinite}
@keyframes m{0%{opacity:0;transform:scale(.6) rotate(-8deg)}18%{opacity:1;transform:scale(1.04)}26%,88%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1)}}
@keyframes w{0%,14%{opacity:0;transform:translateX(-40px)}40%,88%{opacity:1;transform:translateX(0)}100%{opacity:0;transform:translateX(0)}}
@keyframes l{0%,30%{transform:scaleX(0)}50%,88%{transform:scaleX(1)}100%{transform:scaleX(1);opacity:0}}
</style>
<rect width="${W}" height="${H}" fill="${bg}"/>
<g transform="translate(${(W - w * s) / 2},${(H - h * s) / 2}) scale(${s})">${staged}</g>
<rect class="l" x="${(W - w * s) / 2}" y="${(H + h * s) / 2 + 28}" width="${w * s}" height="6" fill="${accent}"/>
</svg>`;
}
