import type { Brief } from "./brief";

export function narrativeOf(b: Brief) {
  return b.narratives.find((x) => x.id === b.selectedNarrativeId) ?? b.narratives[0];
}

/** Design tokens in W3C DTCG format. */
export function toDTCG(b: Brief) {
  const n = narrativeOf(b);
  return {
    color: Object.fromEntries(n.palette.map((p) => [p.role, { $type: "color", $value: p.hex, $description: p.name }])),
    font: {
      display: { $type: "fontFamily", $value: [n.fonts.display, "sans-serif"] },
      text: { $type: "fontFamily", $value: [n.fonts.text, "sans-serif"] },
    },
  };
}

export function toCSS(b: Brief) {
  const n = narrativeOf(b);
  return [":root {", ...n.palette.map((p) => `  --brand-${p.role}: ${p.hex};`), `  --brand-font-display: "${n.fonts.display}", sans-serif;`, `  --brand-font-text: "${n.fonts.text}", sans-serif;`, "}"].join("\n");
}
