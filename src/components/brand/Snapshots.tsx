"use client";
import type { ReactNode } from "react";
import type { Narrative } from "@/lib/brief";
import { BrandMark, paletteOf } from "./NarrativeVisual";

const D = (n: Narrative, w = 700) => ({ fontFamily: `'${n.fonts.display}', sans-serif`, fontWeight: w });
const T = (n: Narrative) => ({ fontFamily: `'${n.fonts.text}', sans-serif` });
export const photoOk = (u?: string) => !!u && (u.startsWith("https://") || u.startsWith("data:image/"));

function Tile({ children, className = "", label, style }: { children: ReactNode; className?: string; label: string; style?: React.CSSProperties }) {
  return (
    <figure className={`relative overflow-hidden rounded-[20px] ${className}`} style={style}>
      {children}
      <figcaption className="absolute left-3 bottom-3 h-6 px-2.5 leading-6 rounded-pill bg-black/35 backdrop-blur text-white text-[11px]">{label}</figcaption>
    </figure>
  );
}

/** Moodboard of how a narrative would look: product in a device, logo on colour, logo in the world, atmosphere. */
export function Snapshots({ n, name, photo, photoLoading, status }: { n: Narrative; name: string; photo?: string; photoLoading?: boolean; status?: string }) {
  const c = paletteOf(n);
  const hasPhoto = photoOk(photo);
  if (n.mockups?.length) return <Mockups n={n} photo={hasPhoto ? photo : undefined} />;
  const note = status === "mark" ? "Drawing three logo candidates with Nano Banana Pro, then the art director picks one…" : status === "mockups" ? "Rendering mockups with your logo: website, app, street, stationery…" : status?.startsWith("error") ? `Mockups failed: ${status.slice(7, 160)}` : "";
  return (
    <div className="relative">
    {note && <div className="absolute z-10 left-3 top-3 right-3 sm:right-auto rounded-pill bg-white/90 backdrop-blur shadow-soft px-4 h-9 flex items-center gap-2 text-[13px]">{!status?.startsWith("error") && <span className="size-2 rounded-full bg-ink pulse-dot" />}{note}</div>}
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
      {/* 1. Site in a laptop, on a studio backdrop */}
      <Tile label="Website" className="col-span-2 sm:col-span-3 aspect-[4/3] sm:aspect-[16/9]" style={{ background: `radial-gradient(120% 90% at 50% 110%, ${c.surface}, #e9e7e3 55%, #dcd9d4)` }}>
        <div className="absolute inset-x-[6%] sm:inset-x-[11%] top-[12%] sm:top-[9%]">
          <div className="rounded-t-[14px] bg-[#111] p-[1.2%] shadow-[0_30px_60px_rgba(0,0,0,.25)]">
            <div className="aspect-[16/10] rounded-[6px] overflow-hidden flex flex-col" style={{ background: c.bg, color: c.text, ...T(n) }}>
              <div className="flex items-center gap-2 px-[4%] py-[2.5%] text-[clamp(7px,1vw,11px)]">
                <BrandMark n={n} name={name} size={18} />
                <span style={D(n)}>{name}</span>
                <span className="ml-auto flex gap-[1.2em] opacity-60"><span>Product</span><span>Story</span><span>Journal</span></span>
                <span className="ml-3 px-[1em] py-[.35em] rounded-full text-white" style={{ background: c.accent }}>Start</span>
              </div>
              <div className="flex-1 grid grid-cols-[1.2fr_1fr] gap-[4%] px-[4%] pb-[4%] items-end">
                <div>
                  <div style={{ ...D(n, 800), lineHeight: 0.95 }} className="text-[clamp(14px,3.1vw,40px)] tracking-tight">{n.tagline}</div>
                  <p className="mt-[3%] text-[clamp(6px,.85vw,11px)] opacity-70 line-clamp-3">{n.bigIdea}</p>
                </div>
                <div className="h-full rounded-[6px] overflow-hidden" style={{ background: hasPhoto ? `center/cover url("${photo}")` : `linear-gradient(160deg, ${c.accent}, ${c.surface})` }} />
              </div>
            </div>
          </div>
          <div className="mx-[-6%] h-[10px] rounded-b-[10px] bg-gradient-to-b from-[#cfcfcf] to-[#9a9a9a]" />
        </div>
      </Tile>

      {/* 2. Logo on colour */}
      <Tile label="Logo" className="aspect-square grid place-items-center" style={{ background: c.accent }}>
        <div className="flex flex-col items-center gap-3 text-white">
          <BrandMark n={n} name={name} size={52} tone="white" />
          <span style={D(n, 800)} className="text-[clamp(16px,2vw,26px)] tracking-tight">{name}</span>
        </div>
      </Tile>

      {/* 3. Logo in the world: a poster on a sunlit wall */}
      <Tile label="In the world" className="aspect-square" style={{ background: "linear-gradient(135deg,#efede9,#d8d4ce)" }}>
        <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(115deg, rgba(0,0,0,0) 0 38px, rgba(0,0,0,.07) 38px 70px)" }} />
        <div className="absolute left-[22%] right-[22%] top-[12%] bottom-[14%] p-[7%] flex flex-col shadow-[8px_14px_28px_rgba(0,0,0,.22)]" style={{ background: c.bg, color: c.text }}>
          <BrandMark n={n} name={name} size={26} />
          <div style={{ ...D(n, 800), lineHeight: 0.95 }} className="mt-auto text-[clamp(11px,1.35vw,18px)] tracking-tight">{n.tagline}</div>
          <div style={T(n)} className="mt-2 text-[8px] opacity-60">{name}</div>
        </div>
        <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(115deg, rgba(255,255,255,.18), rgba(0,0,0,.08))" }} />
      </Tile>

      {/* 4. Atmosphere */}
      <Tile label="Atmosphere" className="col-span-2 sm:col-span-1 aspect-[2/1] sm:aspect-square" style={{ background: `linear-gradient(200deg, ${c.surface}, ${c.accent} 70%, ${c.text})` }}>
        {hasPhoto
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={photo} alt={`${n.title} atmosphere`} className="absolute inset-0 size-full object-cover" />
          : <div className={`absolute inset-0 ${photoLoading ? "animate-pulse" : ""}`} style={{ background: "radial-gradient(60% 50% at 30% 30%, rgba(255,255,255,.35), transparent)" }} />}
        <div className="absolute right-3 top-3 text-white/90 text-[11px]" style={D(n)}>{name}</div>
        {!hasPhoto && <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 text-center text-white/85 text-[12px]">{photoLoading ? "Shooting the atmosphere…" : n.emotion}</div>}
      </Tile>
    </div>
    </div>
  );
}

function Img({ m, className }: { m?: { url: string; label: string }; className: string }) {
  if (!m) return null;
  return (
    <figure className={`relative overflow-hidden rounded-[20px] bg-[#e9e7e3] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={m.url} alt={m.label} className="absolute inset-0 size-full object-cover" />
      <figcaption className="absolute left-3 bottom-3 h-6 px-2.5 leading-6 rounded-pill bg-black/35 backdrop-blur text-white text-[11px]">{m.label}</figcaption>
    </figure>
  );
}

/** Generated mockups (Nano Banana Pro), laid out as a calm editorial grid. */
function Mockups({ n, photo }: { n: Narrative; photo?: string }) {
  const by = (k: string) => n.mockups!.find((m) => m.kind === k);
  const atmosphere = photo ? { url: photo, label: "Atmosphere" } : undefined;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
      <Img m={by("website")} className="col-span-2 aspect-[16/9]" />
      <Img m={by("app")} className="col-span-1 aspect-[3/4] sm:aspect-auto" />
      <Img m={by("poster")} className="aspect-[3/4]" />
      <Img m={by("stationery")} className="aspect-[3/4]" />
      <Img m={atmosphere} className="col-span-2 sm:col-span-1 aspect-[2/1] sm:aspect-[3/4]" />
    </div>
  );
}
