// Design Canon: the design knowledge every generation step works from.
// Each principle has a stable id so directions can cite what shaped them and the art director can grade against it.
// Sources are the canonical texts; wording is our distillation into rules a model can act on.

export type Principle = { id: string; area: "general" | "logo" | "type" | "colour" | "layout" | "identity" | "imagery"; name: string; rule: string; source: string };

export const CANON: Principle[] = [
  // Dieter Rams, ten principles for good design (Vitsœ, 1970s)
  { id: "rams-innovative", area: "general", name: "Good design is innovative", rule: "Find the idea only this company can own; do not restyle the category default.", source: "Dieter Rams" },
  { id: "rams-useful", area: "general", name: "Good design makes a product useful", rule: "Every element earns its place by helping someone understand or act.", source: "Dieter Rams" },
  { id: "rams-aesthetic", area: "general", name: "Good design is aesthetic", rule: "Beauty comes from proportion, rhythm and care, not decoration.", source: "Dieter Rams" },
  { id: "rams-understandable", area: "general", name: "Good design makes a product understandable", rule: "The identity explains what the company is at a glance; no riddles.", source: "Dieter Rams" },
  { id: "rams-unobtrusive", area: "general", name: "Good design is unobtrusive", rule: "The brand frames the content; it never shouts over it.", source: "Dieter Rams" },
  { id: "rams-honest", area: "general", name: "Good design is honest", rule: "Promise only what the product does. No fake luxury, no fake tech.", source: "Dieter Rams" },
  { id: "rams-long-lasting", area: "general", name: "Good design is long-lasting", rule: "Avoid trends that date in a year: gradients, glassmorphism, neon on black.", source: "Dieter Rams" },
  { id: "rams-thorough", area: "general", name: "Good design is thorough down to the last detail", rule: "Spacing, kerning, alignment and states are part of the design, not polish.", source: "Dieter Rams" },
  { id: "rams-environment", area: "general", name: "Good design is environmentally friendly", rule: "Fewer colours, fewer assets, systems that reuse parts.", source: "Dieter Rams" },
  { id: "rams-less", area: "general", name: "As little design as possible", rule: "Less, but better. Remove until it breaks, then put one thing back.", source: "Dieter Rams" },

  // Paul Rand, Sagi Haviv / Chermayeff & Geismar & Haviv on logos
  { id: "rand-simple", area: "logo", name: "A logo is simple", rule: "One idea, few shapes; it must survive at 16 px and in one colour.", source: "Paul Rand, Logos, Flags and Escutcheons" },
  { id: "rand-identifies", area: "logo", name: "A logo identifies, it does not explain", rule: "Never illustrate the business (gears for engineering, leaves for eco). Meaning is earned over time.", source: "Paul Rand" },
  { id: "cgh-distinct", area: "logo", name: "Appropriate, distinctive, simple", rule: "Judge every mark by these three, in that order: does it fit, is it unlike competitors, is it simple.", source: "Chermayeff & Geismar & Haviv, Identify" },
  { id: "logo-wordmark-first", area: "logo", name: "Wordmark first", rule: "Most strong identities are a wordmark or a wordmark with one mark. The typeface carries the voice.", source: "Pentagram / Wolff Olins practice" },
  { id: "logo-negative-space", area: "logo", name: "Use negative space", rule: "One clever cut or counter beats an added shape.", source: "Lindon Leader, FedEx; Rand" },
  { id: "logo-two-colours", area: "logo", name: "One or two colours, flat", rule: "No gradients, shadows or 3D; the logo must reproduce in black, white and the accent.", source: "Identity practice" },

  // Massimo Vignelli, The Vignelli Canon (2010)
  { id: "vignelli-few-typefaces", area: "type", name: "Few typefaces, used well", rule: "One display face and one text face. Hierarchy comes from size and weight, not more fonts.", source: "Massimo Vignelli, The Vignelli Canon" },
  { id: "vignelli-discipline", area: "identity", name: "Discipline", rule: "A consistent system applied with rigour beats a clever one-off.", source: "Massimo Vignelli" },
  { id: "vignelli-timeless", area: "identity", name: "Timelessness", rule: "Design for the next ten years, not this season.", source: "Massimo Vignelli" },
  { id: "vignelli-scale", area: "layout", name: "Scale and contrast", rule: "Use dramatic size contrast between headline and body; avoid many similar sizes.", source: "Massimo Vignelli" },

  // Josef Müller-Brockmann, Grid Systems in Graphic Design (1981)
  { id: "mb-grid", area: "layout", name: "Work on a grid", rule: "Align every element to a column grid and a baseline; consistency reads as trust.", source: "Josef Müller-Brockmann, Grid Systems" },
  { id: "mb-objective", area: "layout", name: "Objective, functional layout", rule: "Order information by importance; whitespace is structure, not emptiness.", source: "Josef Müller-Brockmann" },

  // Robert Bringhurst, The Elements of Typographic Style
  { id: "bringhurst-measure", area: "type", name: "Comfortable measure", rule: "Body text 45 to 75 characters per line, line height 1.4 to 1.6.", source: "Robert Bringhurst" },
  { id: "bringhurst-scale", area: "type", name: "A modular scale", rule: "Choose sizes from one ratio (e.g. 1.25 or 1.333), never ad hoc.", source: "Robert Bringhurst" },
  { id: "bringhurst-pairing", area: "type", name: "Pair by structure", rule: "Pair faces that share proportions or deliberately contrast in one dimension (serif/sans), never two similar sans.", source: "Robert Bringhurst" },
  { id: "type-tracking", area: "type", name: "Track by size", rule: "Tighten large display type slightly, loosen small caps and labels.", source: "Typographic practice" },

  // Colour: Josef Albers, Johannes Itten, perceptual colour (OKLCH)
  { id: "albers-relative", area: "colour", name: "Colour is relative", rule: "Judge colours next to each other, on the real background, never alone.", source: "Josef Albers, Interaction of Color" },
  { id: "itten-contrast", area: "colour", name: "Choose one kind of contrast", rule: "Build the palette on one contrast (light-dark, warm-cool or saturation), not all at once.", source: "Johannes Itten, The Art of Color" },
  { id: "colour-neutral-accent", area: "colour", name: "Neutrals plus one accent", rule: "Background, surface and text are near-neutral; one accent marks the single most important thing.", source: "Identity practice" },
  { id: "colour-chroma", area: "colour", name: "Limit chroma", rule: "Keep the accent under OKLCH chroma ~0.18 and supporting tones quieter. Neon and default violet read as AI.", source: "OKLCH / Björn Ottosson" },
  { id: "colour-material", area: "colour", name: "Colours with a material behind them", rule: "Name colours after real things (clay, ink, moss, paper); it keeps them grounded and specific.", source: "Identity practice" },
  { id: "colour-contrast", area: "colour", name: "Accessible contrast", rule: "Text passes WCAG AA (4.5:1); the accent holds 3:1 on the background.", source: "WCAG 2.2" },

  // Identity practice and anti-slop (Refero design guide)
  { id: "identity-system", area: "identity", name: "A system, not a logo", rule: "Logo, type, colour, imagery and voice follow one idea and repeat it everywhere.", source: "Wolff Olins / Pentagram" },
  { id: "slop-no-cards", area: "layout", name: "No cards everywhere", rule: "Use hierarchy and whitespace; boxes around every element look generated.", source: "Refero anti-AI-slop guide" },
  { id: "slop-no-violet", area: "colour", name: "No default indigo or violet", rule: "Only use purple when the strategy asks for it.", source: "Refero anti-AI-slop guide" },
  { id: "slop-real-imagery", area: "imagery", name: "Real imagery", rule: "Use real or photographic imagery with art direction; no abstract blobs or generic 3D.", source: "Refero anti-AI-slop guide" },
  { id: "imagery-one-grade", area: "imagery", name: "One colour grade", rule: "All photography shares one light and colour grade drawn from the palette.", source: "Art direction practice" },
];

/** Great identities and why they work: few-shot examples for the engine. */
export const EXEMPLARS = [
  { name: "Braun (Dieter Rams era)", why: "Wordmark with a raised A, grey and black with one accent colour for function. Proves 'less but better'." },
  { name: "Zalando", why: "Simple lowercase wordmark plus a minimal play-button mark in one orange; the mark is a geometric idea, not an illustration." },
  { name: "Stripe", why: "Custom-set wordmark, generous whitespace, one confident colour family; the product UI is the imagery." },
  { name: "Linear", why: "Quiet near-black palette, precise sans, one accent; craft lives in spacing and motion, not ornament." },
  { name: "Teenage Engineering", why: "Utilitarian type, grid-led layouts, a single bright accent on neutral hardware; playful through restraint." },
  { name: "Muji", why: "No logo spectacle at all: plain type on kraft and white. The absence of branding is the brand." },
  { name: "Aesop", why: "Serif wordmark, amber and cream, long-form writing; consistency across every shop and bottle." },
  { name: "Mailchimp (Collins)", why: "A characterful mascot mark balanced by a calm wordmark and a strict two-colour palette." },
];

export const canonFor = (areas: Principle["area"][]) => CANON.filter((p) => areas.includes(p.area));
export const principleById = (id: string) => CANON.find((p) => p.id === id);

/** Canon as prompt text for the given areas. */
export function canonText(areas: Principle["area"][], withExemplars = false) {
  return [
    "Design canon (follow it; cite principle ids when asked):",
    ...canonFor(areas).map((p) => `- [${p.id}] ${p.name}: ${p.rule} (${p.source})`),
    withExemplars ? `Exemplary identities and why they work:\n${EXEMPLARS.map((e) => `- ${e.name}: ${e.why}`).join("\n")}` : "",
  ].filter(Boolean).join("\n");
}

/** The canon as a readable markdown document. */
export function canonMarkdown() {
  const areas: Principle["area"][] = ["general", "logo", "type", "colour", "layout", "identity", "imagery"];
  const title: Record<string, string> = { general: "General (Dieter Rams)", logo: "Logo", type: "Typography", colour: "Colour", layout: "Layout and grid", identity: "Identity systems", imagery: "Imagery" };
  return [
    "# Done design canon", "",
    "The design knowledge Done's engine works from. Every direction cites the principles it follows; the art director grades every output against them.", "",
    ...areas.flatMap((a) => [`## ${title[a]}`, "", ...canonFor([a]).map((p) => `- **${p.name}** (\`${p.id}\`). ${p.rule} _Source: ${p.source}._`), ""]),
    "## Exemplars", "", ...EXEMPLARS.map((e) => `- **${e.name}.** ${e.why}`), "",
  ].join("\n");
}
