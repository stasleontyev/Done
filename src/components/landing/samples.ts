import type { Narrative } from "@/lib/brief";
import { mockNarratives } from "@/lib/mock";

// Sample directions for the landing gallery. Illustrative, not customer work.
export type Sample = { name: string; n: Narrative };

const base = mockNarratives("Northwind");
const mk = (name: string, title: string, tagline: string, accent: string, bg: string, text: string, surface: string, display: string, textFont = "Inter"): Sample => ({
  name,
  n: { ...base[0], id: name, title, tagline, emotion: title, palette: [{ name: "a", hex: accent, role: "accent" }, { name: "b", hex: bg, role: "background" }, { name: "t", hex: text, role: "text" }, { name: "s", hex: surface, role: "surface" }], fonts: { display, text: textFont } },
});

export const SAMPLES: Sample[] = [
  { name: "Northwind", n: base[0] },
  mk("Halden", "Slow ground", "Grown, not made.", "#1F4D3A", "#F4EFE6", "#14221B", "#DCD3C3", "Instrument Serif"),
  { name: "Northwind", n: base[2] },
  mk("Ossa", "Warm clay", "Made by hand, kept for years.", "#C8553D", "#F2E8DC", "#2B1A14", "#E6D3BF", "Syne", "Manrope"),
  mk("Mira", "Soft focus", "Think clearer.", "#7C6CF2", "#F6F4FF", "#17142B", "#E4E0FF", "Sora"),
  { name: "Northwind", n: base[1] },
  mk("Kiln", "Heat", "Fired, not printed.", "#E63B2E", "#FFFFFF", "#111111", "#F1F1F1", "Archivo Black", "Archivo"),
  mk("Tidal", "Depth", "Calm under pressure.", "#0F4C5C", "#E8F1F2", "#0B2228", "#CFE2E5", "Newsreader", "Hanken Grotesk"),
];

export const FONTS = [...new Set(SAMPLES.flatMap((s) => [s.n.fonts.display, s.n.fonts.text]))];
