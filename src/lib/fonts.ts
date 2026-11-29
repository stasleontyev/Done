/** Curated OFL fonts available on Google Fonts, tagged loosely by character. */
export const FONT_CATALOG = [
  "Inter", "Geist", "Manrope", "DM Sans", "Plus Jakarta Sans", "Space Grotesk", "Sora", "Outfit", "Urbanist", "Figtree",
  "IBM Plex Sans", "IBM Plex Mono", "JetBrains Mono", "Space Mono", "Unbounded", "Syne", "Bricolage Grotesque", "Archivo",
  "Archivo Black", "Anton", "Bebas Neue", "Oswald", "Fraunces", "Playfair Display", "DM Serif Display", "Instrument Serif",
  "Libre Caslon Text", "Cormorant Garamond", "EB Garamond", "Newsreader", "Lora", "Young Serif", "Rubik", "Nunito",
  "Quicksand", "Baloo 2", "Lexend", "Familjen Grotesk", "Schibsted Grotesk", "Hanken Grotesk",
];

/** Families in the catalogue that ship Cyrillic on Google Fonts (conservative list). */
export const CYRILLIC = new Set(["Inter", "Manrope", "IBM Plex Sans", "IBM Plex Mono", "JetBrains Mono", "Rubik", "Nunito", "Lora", "EB Garamond", "Cormorant Garamond", "Playfair Display", "Oswald", "Unbounded"]);

/** Type classes, one per direction slot, so the three directions differ in typographic character, not just in weight. */
export const TYPE_CLASSES = [
  { label: "Serif-led, editorial", display: ["Fraunces", "Playfair Display", "DM Serif Display", "Instrument Serif", "Libre Caslon Text", "Cormorant Garamond", "EB Garamond", "Newsreader", "Young Serif", "Lora"] },
  { label: "Neo-grotesk or geometric sans, rational", display: ["Inter", "Geist", "Manrope", "DM Sans", "Space Grotesk", "Sora", "Outfit", "Familjen Grotesk", "Schibsted Grotesk", "Hanken Grotesk", "Archivo", "IBM Plex Sans", "Figtree", "Urbanist", "Plus Jakarta Sans"] },
  { label: "Expressive display, mono or rounded: characterful", display: ["Unbounded", "Syne", "Bricolage Grotesque", "Archivo Black", "Anton", "Bebas Neue", "Oswald", "Rubik", "Nunito", "Quicksand", "Baloo 2", "Lexend", "Space Mono", "IBM Plex Mono", "JetBrains Mono"] },
] as const;
