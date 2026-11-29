"use client";
import { AXES, type Narrative } from "@/lib/brief";
import { GoogleFonts, PlaceholderMark, cx } from "@/components/ui";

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
        <BrandMark n={n} name={name} size={44} />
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

export function AxesBars({ axes, onChange }: { axes: Narrative["axes"]; onChange?: (axes: Narrative["axes"]) => void }) {
  return (
    <div className="space-y-2">
      {AXES.map((a) => {
        const v = axes[a.key];
        const pct = ((v + 2) / 4) * 100;
        return (
          <div key={a.key} className="flex items-center gap-3 text-[12px] text-muted">
            <span className="w-[72px] text-right">{a.left}</span>
            <div className="relative flex-1 h-1.5 rounded-full bg-line">
              <span className={cx("absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-ink pointer-events-none", onChange ? "size-4 shadow-soft" : "size-3")} style={{ left: `${pct}%` }} />
              {onChange && <input type="range" min={-2} max={2} step={0.25} value={v} aria-label={`${a.left} to ${a.right}`}
                onChange={(e) => onChange({ ...axes, [a.key]: Number(e.target.value) })}
                className="absolute -inset-y-2 inset-x-0 w-full opacity-0 cursor-grab active:cursor-grabbing" />}
            </div>
            <span className="w-[72px]">{a.right}</span>
          </div>
        );
      })}
    </div>
  );
}

/** The narrative's mark: generated SVG (rendered as <img>, so it can't run code) or a placeholder. */
export function BrandMark({ n, name, size = 44, tone = "color" }: { n: Narrative; name: string; size?: number; tone?: "color" | "white" | "black" }) {
  const c = paletteOf(n);
  if (!n.markSvg) {
    const fg = tone === "white" ? "#fff" : tone === "black" ? "#000" : c.accent;
    return <PlaceholderMark name={name} color={tone === "color" ? c.bg : tone === "white" ? c.accent : "#fff"} bg={fg} size={size} />;
  }
  const filter = tone === "white" ? "brightness(0) invert(1)" : tone === "black" ? "brightness(0)" : undefined;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`data:image/svg+xml;utf8,${encodeURIComponent(n.markSvg)}`} width={size} height={size} alt={`${name} mark`} style={{ filter }} />;
}
