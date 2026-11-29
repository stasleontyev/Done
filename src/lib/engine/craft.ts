// Design knowledge the visual engine works from. Distilled from identity practice (Pentagram, Wolff Olins, Koto case studies),
// Paul Rand / Sagi Haviv on logo craft, and the Refero anti-slop guide. Every logo, palette and mockup prompt includes it.

export const LOGO_CRAFT = `Logo craft principles:
- Restraint first. Most great identities are a wordmark, or a wordmark with one simple mark. Think Zalando, Stripe, Aesop, Linear, Muji.
- A logo is not an illustration of what the company does. Never draw gears, documents, lightbulbs, rockets, globes, shields, checkmarks, circuit lines, brains, handshakes, leaves, chat bubbles or dots for "AI".
- A mark is either typographic (a letter, ligature or cut in the letterform) or a single geometric idea (one shape with one twist), or, only when the brand is playful, a simple character/mascot.
- One or two colours. Flat. No gradients, no shadows, no 3D, no outlines around a box, no tiny details: it must read at 16 px and in one colour.
- Negative space and proportion do the work. Fewer shapes beat more shapes.
- The wordmark is set in a real typeface with careful tracking; it carries the personality more than any symbol.`;

export const COLOR_CRAFT = `Colour principles:
- Follow the direction's palette strategy (light, dark or colour-led). Outside the brand colour, keep tones quiet; the accent marks the single most important thing.
- One accent, used sparingly for the single most important action or element. A second accent only if the brand is loud by nature.
- Avoid oversaturated, neon or "default AI" colours (electric violet, indigo, cyan-on-black, lime on black) unless the strategy demands loudness.
- Prefer colours with a material or place behind them (clay, ink, stone, moss, paper) over pure hues.
- Text on background must pass WCAG AA; the accent must hold 3:1 against the background.`;

/** Logo archetype per direction, so the three directions differ in kind, not just in colour. */
export const ARCHETYPES = [
  { id: "wordmark", label: "Wordmark", brief: "Wordmark only: the name set in the display typeface, tuned tracking, no symbol." },
  { id: "monogram", label: "Wordmark + minimal mark", brief: "Wordmark plus a minimal mark: one letter or one geometric idea, as restrained as Zalando's or Stripe's." },
  { id: "emblem", label: "Wordmark + character mark", brief: "Wordmark plus a more characterful mark: a simple mascot, figure or object with personality, still flat and one or two colours." },
] as const;
export type Archetype = (typeof ARCHETYPES)[number]["id"];

/** Photographic realism for every photo the engine asks for: it must read as a real photograph, not an AI render. */
export const PHOTO_CRAFT = `Photography standard: indistinguishable from a real photograph by a top editorial photographer.
- Camera and optics: full-frame camera, 35 mm or 50 mm prime at f/2-f/4 for people and places, 85-100 mm for details; true depth of field, natural lens falloff, subtle grain like ISO 400 film.
- Light: one motivated source (window light, late-afternoon sun, overcast sky, practical lamps); real shadows and highlights, no flat studio glow, no HDR, no rim-light halos.
- Materials: honest textures (fabric weave, skin pores, wood grain, scuffs, dust, fingerprints); slight imperfections and lived-in details.
- People, if any: natural candid poses, asymmetric real faces with real skin, correct hands with five fingers, ordinary clothes; never posed stock smiles.
- Colour: one coherent grade pulled from the brand palette, muted and filmic rather than saturated.
- Never: plastic or waxy skin, perfect symmetry, over-smoothed surfaces, glowing edges, surreal objects, extra limbs, warped text, CGI look, bokeh balls, lens flares, anything that reads as AI-generated.`;
