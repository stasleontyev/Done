"use client";
import { AXES, type Narrative } from "@/lib/brief";
import { GoogleFonts, PlaceholderMark } from "@/components/ui";

export function paletteOf(n: Narrative) {
  const by = (r: string) => n.palette.find((p) => p.role === r)?.hex;
  return { accent: by("accent") ?? "#000", bg: by("background") ?? "#fff", text: by("text") ?? "#000", surface: by("surface") ?? "#eee" };
}

/** Mini brand board: mark, type pair, palette, one mock surface. */
export function NarrativeVisual({ n, name }: { n: Narrative; name: string }) {
  const c = paletteOf(n);
  return (
    <div className="rounded-[28px] overflow-hidden" style={{ background: c.bg, color: c.text }}>
      <GoogleFonts families={[n.fonts.display, n.fonts.text]} />
      <div className="p-6 flex items-center gap-3">
        <PlaceholderMark name={name} color={c.bg} bg={c.accent} size={44} />
        <span style={{ fontFamily: n.fonts.display, fontWeight: 800 }} className="text-[24px] tracking-tight">{name}</span>
      </div>
      <div className="px-6 pb-6">
        <div style={{ fontFamily: n.fonts.display, fontWeight: 800, lineHeight: 1 }} className="text-[34px] tracking-tight">{n.tagline}</div>
        <div style={{ fontFamily: n.fonts.text }} className="mt-3 text-[14px] opacity-70">{n.fonts.display} / {n.fonts.text}</div>
      </div>
      <div className="flex h-12">
        {n.palette.map((p) => <div key={p.hex} className="flex-1" style={{ background: p.hex }} title={`${p.name} ${p.hex}`} />)}
      </div>
    </div>
  );
}

export function AxesBars({ axes }: { axes: Narrative["axes"] }) {
  return (
    <div className="space-y-2">
      {AXES.map((a) => {
        const v = axes[a.key];
        const pct = ((v + 2) / 4) * 100;
        return (
          <div key={a.key} className="flex items-center gap-3 text-[12px] text-muted">
            <span className="w-[72px] text-right">{a.left}</span>
            <div className="relative flex-1 h-1.5 rounded-full bg-line">
              <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-3 rounded-full bg-ink" style={{ left: `${pct}%` }} />
            </div>
            <span className="w-[72px]">{a.right}</span>
          </div>
        );
      })}
    </div>
  );
}
