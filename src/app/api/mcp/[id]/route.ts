import { createMcpHandler } from "mcp-handler";
import { searchLibrary } from "@/lib/library";
import { z } from "zod";
import { getBrand } from "@/lib/db";
import { toBrandMd } from "@/lib/brandmd";
import { checkContent } from "@/lib/manager";
import { narrativeOf, toCSS, toDTCG } from "@/lib/tokens";

export const maxDuration = 120;

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });

async function handle(req: Request, ctx: RouteContext<"/api/mcp/[id]">) {
  const { id } = await ctx.params;
  const brand = await getBrand(id);
  if (!brand) return Response.json({ error: "brand not found" }, { status: 404 });

  const handler = createMcpHandler((server) => {
    server.registerTool("get_brand_context", {
      title: "Get brand context",
      description: `Who ${brand.name} is, how it speaks, its values, do and don't. Call this before writing or designing anything for ${brand.name}.`,
      inputSchema: z.object({}),
    }, async () => text(toBrandMd(brand)));

    server.registerTool("get_guidelines", {
      title: "Get guidelines",
      description: "Rules for one guidebook section.",
      inputSchema: z.object({ section: z.enum(["Voice & Tone", "Color", "Typography", "Logo", "Imagery", "all"]) }),
    }, async ({ section }) => {
      const rs = brand.rules.filter((r) => section === "all" || r.section === section);
      return text(rs.map((r) => `[${r.id}] ${r.text}${r.ok ? `\nok: ${r.ok}` : ""}${r.bad ? `\nnot ok: ${r.bad}` : ""}`).join("\n\n") || "No rules for this section yet.");
    });

    server.registerTool("get_tokens", {
      title: "Get design tokens",
      description: "Brand design tokens as DTCG JSON or a CSS theme.",
      inputSchema: z.object({ format: z.enum(["dtcg", "css"]).default("dtcg") }),
    }, async ({ format }) => text(format === "css" ? toCSS(brand) : JSON.stringify(toDTCG(brand), null, 2)));

    server.registerTool("search_assets", {
      title: "Search asset storage",
      description: `Search every generated asset of ${brand.name} (logos, palettes, type, voice, images, personas, strategy) by words in name, type, tags, direction or prompt. Returns metadata, versions and file links.`,
      inputSchema: z.object({ query: z.string().default(""), type: z.string().optional() }),
    }, async ({ query, type }) => {
      const hits = searchLibrary(brand.library ?? [], query).filter((r) => !type || r.type === type).slice(0, 30);
      return text(hits.length ? JSON.stringify(hits.map(({ fp: _fp, data, ...r }) => (void _fp, { ...r, preview: data?.slice(0, 300) })), null, 2) : "No assets match.");
    });

    server.registerTool("get_assets", {
      title: "Get assets",
      description: "Brand assets: palette, fonts, logo usage.",
      inputSchema: z.object({ type: z.enum(["palette", "fonts", "logo"]) }),
    }, async ({ type }) => {
      const n = narrativeOf(brand);
      if (type === "palette") return text(JSON.stringify(n.palette, null, 2));
      if (type === "fonts") return text(`Display: ${n.fonts.display}\nText: ${n.fonts.text}\nBoth on Google Fonts.`);
      return text(`Logo: use on ${n.palette.find((p) => p.role === "background")?.hex} or accent ${n.palette.find((p) => p.role === "accent")?.hex}. Keep clear space equal to the mark height.`);
    });

    server.registerTool("check_asset", {
      title: "Check content against the brand",
      description: `Brand manager. Checks a draft (post, headline, page copy, CSS with colors) against ${brand.name}'s rules and matrix. Returns score, violations with rule ids and a fixed version. Always run before publishing.`,
      inputSchema: z.object({ content: z.string(), channel: z.string().optional().describe("e.g. linkedin, landing, email") }),
    }, async ({ content, channel }) => text(JSON.stringify(await checkContent(brand, content, channel), null, 2)));
  }, { serverInfo: { name: `done-brand-${brand.name}`, version: "0.1.0" } });

  return handler(req);
}

export { handle as GET, handle as POST, handle as DELETE };
