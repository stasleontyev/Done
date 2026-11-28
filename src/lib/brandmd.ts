import { catalogItem } from "./tiers";
import type { Brief } from "./brief";

/** brand.md: the full context an agent needs to write and design as this brand. */
export function toBrandMd(b: Brief): string {
  const n = b.narratives.find((x) => x.id === b.selectedNarrativeId) ?? b.narratives[0];
  const m = b.matrix;
  const lines = [
    `# ${b.name} — brand context`,
    "",
    n ? `> ${n.tagline}` : "",
    "",
    "## Commitment matrix",
    m ? [
      `- Identity (who they are): ${m.identity}`,
      `- Aims (what they want): ${m.aims}`,
      `- Mores (what they believe): ${m.mores}`,
      `- Purpose (why we exist): ${m.purpose}`,
      `- Onlyness (what makes us the only): ${m.onlyness}`,
      `- Values: ${m.values.join(", ")}`,
    ].join("\n") : "_not yet_",
    "",
    n ? [
      `## Narrative: ${n.title}`,
      n.bigIdea,
      "",
      n.story,
      "",
      `- We speak: ${n.howWeSpeak}`,
      `- We look: ${n.howWeLook}`,
      `- We act: ${n.howWeAct}`,
      "",
      "## Tokens",
      ...n.palette.map((p) => `- color.${p.role}: ${p.hex} (${p.name})`),
      `- font.display: ${n.fonts.display}`,
      `- font.text: ${n.fonts.text}`,
    ].join("\n") : "",
    "",
    "## Rules",
    ...b.rules.map((r) => `- [${r.id}] (${r.kind}, ${r.scope}) ${r.text}${r.ok ? `\n  - ok: ${r.ok}` : ""}${r.bad ? `\n  - not ok: ${r.bad}` : ""}`),
    "",
  ];
  for (const [id, x] of Object.entries(b.extras ?? {})) if (x.md) lines.push("", `## ${catalogItem(id)?.name ?? id}`, "", x.md.replace(/^#{1,2} .*\n+/, ""));
  return lines.filter((l) => l !== undefined).join("\n");
}

/** SKILL.md: tells an agent how to use this brand (pairs with brand.md and the MCP server). */
export function toSkillMd(b: Brief, mcpUrl: string): string {
  const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand";
  return `---
name: ${slug}-brand
description: Write, design or review anything for ${b.name} in its brand voice and visual identity. Use for posts, pages, decks, UI copy and visuals.
---

# ${b.name} brand

1. Read \`brand.md\` (or call \`get_brand_context\` on the MCP server: ${mcpUrl}).
2. Pull exact values with \`get_tokens\` (colors, fonts). Never invent colors.
3. Draft the asset following "We speak / We look / We act".
4. After every generation, run \`check_asset\` on the draft (text, HTML, SVG or an image URL). Fix every error and run it again, at most 3 rounds. If it still fails or \`needsHuman\` is true, stop and ask a person.
5. Explain choices in the language of the commitment matrix (Identity, Aims, Mores, Purpose, Onlyness, Values).
`;
}
