import { generateObject } from "ai";
import { z } from "zod";
import type { Brief } from "./brief";
import { exactChecks, fixExact, type CheckResult } from "./check";
import { hasLLM } from "./engine/llm";

const MODEL = process.env.ENGINE_MODEL || "anthropic/claude-sonnet-5.5";

const Judgment = z.object({
  score: z.number().min(0).max(100),
  summary: z.string().describe("One sentence verdict, in the brand's own voice"),
  violations: z.array(z.object({
    ruleId: z.string(),
    matrixCell: z.enum(["identity", "aims", "mores", "purpose", "onlyness", "values"]),
    message: z.string().describe("What is off and why, referencing the rule"),
    excerpt: z.string().optional(),
    severity: z.enum(["error", "warn"]),
  })),
  fixed: z.string().describe("The corrected version, same format and length, fully on-brand"),
  needsHuman: z.boolean().describe("true if rules conflict or you are unsure; then do not over-fix"),
});

const ROLE_TONE = { founder: "Explain in business terms.", designer: "Explain in design terms.", marketer: "Explain in marketing and product terms." };

/** Brand manager: exact checks in code, judgment by Claude against the narrative rules and the matrix. */
export type Attachment = { name: string; mediaType: string; data: string }; // data: base64 data URL

export async function checkContent(b: Brief, content: string, channel = "general", files: Attachment[] = []): Promise<CheckResult> {
  const exact = exactChecks(b, content, channel);
  if (!hasLLM()) {
    return { score: Math.max(0, 100 - exact.length * 20), violations: exact, fixed: exact.length ? fixExact(b, content) : undefined, needsHuman: false, summary: exact.length ? `${exact.length} issue(s) found.` : "Sounds like us." };
  }
  const n = b.narratives.find((x) => x.id === b.selectedNarrativeId) ?? b.narratives[0];
  const prompt = `Matrix: ${JSON.stringify(b.matrix)}
Narrative "${n.title}": speak: ${n.howWeSpeak} / look: ${n.howWeLook} / act: ${n.howWeAct}. Tagline: ${n.tagline}.
Palette: ${n.palette.map((p) => `${p.role} ${p.hex}`).join(", ")}. Fonts: ${n.fonts.display} / ${n.fonts.text}.
Rules:\n${b.rules.map((r) => `- [${r.id}] (${r.kind}/${r.scope}, protects ${r.matrixCell}) ${r.text}`).join("\n")}
Deterministic checks already found: ${JSON.stringify(exact)}

Channel: ${channel}
${files.length ? `Attached files: ${files.map((f) => f.name).join(", ")}. Judge their visuals (colors, type, logo use, imagery) and any text in them. For "fixed", describe concrete changes for files and rewrite any text.` : ""}
Content to check:
"""
${content}
"""`;
  const { object } = await generateObject({
    model: MODEL,
    schema: Judgment,
    system: `You are the brand manager of ${b.name}. You check content against the brand and fix it. ${ROLE_TONE[b.input.role]}
Every violation must cite a rule id from the list and the matrix cell it protects. Keep facts from the original; change only what breaks the brand.`,
    messages: [{
      role: "user",
      content: [
        { type: "text", text: prompt },
        ...files.map((f) => f.mediaType.startsWith("image/")
          ? { type: "image" as const, image: f.data }
          : { type: "file" as const, data: f.data, mediaType: f.mediaType }),
      ],
    }],
  });
  const seen = new Set(object.violations.map((v) => v.excerpt?.toLowerCase()));
  const violations = [...exact.filter((e) => !seen.has(e.excerpt?.toLowerCase())), ...object.violations];
  return { ...object, violations, score: exact.length ? Math.min(object.score, 100 - exact.length * 15) : object.score };
}
