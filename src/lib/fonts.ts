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

/** Type classes, one per direction slot. Only refined faces; weak ones (rounded, overused geometrics) are left out. */
export const TYPE_CLASSES = [
  { label: "Serif-led, editorial", display: ["Instrument Serif", "Newsreader", "Cormorant Garamond", "Fraunces", "EB Garamond", "Libre Caslon Text", "DM Serif Display", "Young Serif"] },
  { label: "Neo-grotesk, rational", display: ["Geist", "Hanken Grotesk", "Schibsted Grotesk", "Manrope", "Inter", "Archivo", "Familjen Grotesk", "IBM Plex Sans"] },
  { label: "Expressive display or mono, characterful", display: ["Unbounded", "Anton", "Space Grotesk", "IBM Plex Mono", "Syne", "Bricolage Grotesque", "Archivo Black", "JetBrains Mono"] },
] as const;

/**
 * Retail faces from independent foundries, keyed by the free Google font we preview them with.
 * Font files are licensed per customer, so the product only names the face, links to buy it and previews a close free match.
 */
export const RETAIL: Record<string, { name: string; foundry: string; url: string }> = {
  "Instrument Serif": { name: "PP Editorial New", foundry: "Pangram Pangram", url: "https://pangrampangram.com/products/editorial-new" },
  "Newsreader": { name: "ABC Arizona Serif", foundry: "Dinamo", url: "https://abcdinamo.com/typefaces/arizona" },
  "Cormorant Garamond": { name: "PP Eiko", foundry: "Pangram Pangram", url: "https://pangrampangram.com/products/eiko" },
  "Geist": { name: "ABC Diatype", foundry: "Dinamo", url: "https://abcdinamo.com/typefaces/diatype" },
  "Hanken Grotesk": { name: "ABC Monument Grotesk", foundry: "Dinamo", url: "https://abcdinamo.com/typefaces/monument-grotesk" },
  "Schibsted Grotesk": { name: "ABC Whyte", foundry: "Dinamo", url: "https://abcdinamo.com/typefaces/whyte" },
  "Manrope": { name: "PP Mori", foundry: "Pangram Pangram", url: "https://pangrampangram.com/products/mori" },
  "Inter": { name: "PP Neue Montreal", foundry: "Pangram Pangram", url: "https://pangrampangram.com/products/neue-montreal" },
  "Archivo": { name: "PP Right Grotesk", foundry: "Pangram Pangram", url: "https://pangrampangram.com/products/right-grotesk" },
  "Unbounded": { name: "PP Monument Extended", foundry: "Pangram Pangram", url: "https://pangrampangram.com/products/monument-extended" },
  "Anton": { name: "PP Formula Condensed", foundry: "Pangram Pangram", url: "https://pangrampangram.com/products/formula" },
  "Space Grotesk": { name: "ABC Favorit", foundry: "Dinamo", url: "https://abcdinamo.com/typefaces/favorit" },
  "IBM Plex Mono": { name: "ABC Diatype Mono", foundry: "Dinamo", url: "https://abcdinamo.com/typefaces/diatype" },
};
