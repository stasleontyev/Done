"use client";
import type { CSSProperties, ReactNode } from "react";
import { BrandMark, paletteOf } from "@/components/brand/NarrativeVisual";
import { SAMPLES, type Sample } from "./samples";

const D = (s: Sample, w = 700): CSSProperties => ({ fontFamily: `'${s.n.fonts.display}', sans-serif`, fontWeight: w });
const T = (s: Sample): CSSProperties => ({ fontFamily: `'${s.n.fonts.text}', sans-serif` });

function Box({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`relative overflow-hidden rounded-[14px] mb-3 sm:mb-4 break-inside-avoid ${className}`} style={style}>{children}</div>;
}

const tiles: ((s: Sample) => ReactNode)[] = [
  // logo on colour
  (s) => { const c = paletteOf(s.n); return (
    <Box className="aspect-[4/5] grid place-items-center" style={{ background: c.accent }}>
      <div className="flex flex-col items-center gap-3 text-white"><BrandMark n={s.n} name={s.name} size={56} tone="white" /><span style={D(s, 800)} className="text-[24px] tracking-tight">{s.name}</span></div>
    </Box>); },
  // poster on a wall
  (s) => { const c = paletteOf(s.n); return (
    <Box className="aspect-square" style={{ background: "linear-gradient(135deg,#efede9,#d6d1ca)" }}>
      <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(115deg, transparent 0 42px, rgba(0,0,0,.06) 42px 80px)" }} />
      <div className="absolute left-[20%] right-[20%] top-[10%] bottom-[12%] p-[8%] flex flex-col shadow-[10px_16px_30px_rgba(0,0,0,.22)]" style={{ background: c.bg, color: c.text }}>
        <BrandMark n={s.n} name={s.name} size={24} />
        <div style={{ ...D(s, 800), lineHeight: 0.95 }} className="mt-auto text-[19px] tracking-tight">{s.n.tagline}</div>
      </div>
    </Box>); },
  // type specimen
  (s) => { const c = paletteOf(s.n); return (
    <Box className="aspect-[4/5] p-6 flex flex-col" style={{ background: c.bg, color: c.text }}>
      <div className="text-[11px] opacity-50" style={T(s)}>{s.n.fonts.display}</div>
      <div style={{ ...D(s, 600), lineHeight: 0.9 }} className="text-[120px] tracking-tight mt-auto">Aa</div>
      <div className="text-[12px] opacity-60 mt-2" style={T(s)}>ABCDEFGHIJKLM 0123456789</div>
    </Box>); },
  // phone screen
  (s) => { const c = paletteOf(s.n); return (
    <Box className="aspect-[3/4] grid place-items-center" style={{ background: c.surface }}>
      <div className="w-[52%] aspect-[9/19] rounded-[22px] bg-[#111] p-[3%] shadow-[0_24px_40px_rgba(0,0,0,.25)]">
        <div className="size-full rounded-[18px] p-3 flex flex-col" style={{ background: c.bg, color: c.text, ...T(s) }}>
          <div className="flex items-center gap-1.5"><BrandMark n={s.n} name={s.name} size={14} /><span className="text-[9px]" style={D(s)}>{s.name}</span></div>
          <div className="mt-3 flex-1 rounded-[10px]" style={{ background: `linear-gradient(160deg, ${c.accent}, ${c.surface})` }} />
          <div style={{ ...D(s, 800), lineHeight: 0.95 }} className="mt-3 text-[15px] tracking-tight">{s.n.tagline}</div>
          <div className="mt-3 h-6 rounded-full text-[9px] grid place-items-center text-white" style={{ background: c.accent }}>Get started</div>
        </div>
      </div>
    </Box>); },
  // palette
  (s) => (
    <Box className="aspect-[5/4] flex">
      {s.n.palette.map((p) => <div key={p.hex} className="flex-1 flex items-end p-2 text-[10px]" style={{ background: p.hex, color: p.role === "text" || p.role === "accent" ? "#fff" : "#0006" }}>{p.hex}</div>)}
    </Box>),
  // atmosphere
  (s) => { const c = paletteOf(s.n); return (
    <Box className="aspect-[4/5]" style={{ background: `linear-gradient(200deg, ${c.surface}, ${c.accent} 65%, ${c.text})` }}>
      <div className="absolute inset-0" style={{ background: "radial-gradient(55% 45% at 30% 28%, rgba(255,255,255,.38), transparent)" }} />
      <div className="absolute left-4 bottom-4 text-white/90 text-[13px]" style={D(s, 500)}>{s.n.title}</div>
    </Box>); },
  // business card
  (s) => { const c = paletteOf(s.n); return (
    <Box className="aspect-square grid place-items-center" style={{ background: "#e4e2de" }}>
      <div className="absolute w-[64%] aspect-[1.7] rotate-[8deg] translate-x-[12%] -translate-y-[16%] p-4 grid place-items-center shadow-[6px_12px_24px_rgba(0,0,0,.18)]" style={{ background: c.accent }}>
        <BrandMark n={s.n} name={s.name} size={34} tone="white" />
      </div>
      <div className="absolute w-[64%] aspect-[1.7] -rotate-6 -translate-x-[10%] translate-y-[18%] p-4 flex flex-col justify-between shadow-[6px_12px_24px_rgba(0,0,0,.2)]" style={{ background: c.bg, color: c.text }}>
        <div className="flex items-center gap-2"><BrandMark n={s.n} name={s.name} size={16} /><span style={D(s)} className="text-[12px]">{s.name}</span></div>
        <div className="text-[9px] leading-tight opacity-70" style={T(s)}>Alex Rivera · Founder<br />hello@{s.name.toLowerCase()}.com</div>
      </div>
    </Box>); },
  // sound logo
  (s) => { const c = paletteOf(s.n); return (
    <Box className="aspect-[5/4] p-5 flex flex-col" style={{ background: c.bg, color: c.text }}>
      <div className="text-[11px] opacity-50">Sound logo · 4 s</div>
      <div className="mt-auto flex items-end gap-[3px] h-16">{Array.from({ length: 34 }, (_, i) => <span key={i} className="flex-1 rounded-full" style={{ background: c.accent, height: `${Math.round(18 + Math.abs(Math.sin(i * 0.9 + s.name.length)) * 82)}%` }} />)}</div>
    </Box>); },
];

/** Masonry of sample brand pieces, Savee-style. */
export function Gallery() {
  const items = Array.from({ length: 16 }, (_, i) => tiles[(i * 3 + Math.floor(i / tiles.length)) % tiles.length](SAMPLES[i % SAMPLES.length]));
  return <div className="columns-2 sm:columns-3 lg:columns-5 gap-3 sm:gap-4">{items.map((t, i) => <div key={i}>{t}</div>)}</div>;
}

/** Small square used inline in the hero headline. */
export function Chip({ i }: { i: number }) {
  const s = SAMPLES[i % SAMPLES.length];
  const c = paletteOf(s.n);
  return (
    <span className="inline-grid place-items-center align-middle size-[0.82em] rounded-[0.2em] mx-[0.12em] -translate-y-[0.06em] shadow-[0_8px_20px_rgba(0,0,0,.15)]" style={{ background: c.accent }}>
      <BrandMark n={s.n} name={s.name} size={28} tone="white" />
    </span>
  );
}
