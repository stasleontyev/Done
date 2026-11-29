import { z } from "zod";
import { BriefSchema } from "@/lib/brief";
import { hasLLM, writeAsset } from "@/lib/engine/llm";
import { makeImage, makeSound, makeVideo, storeFile } from "@/lib/engine/media";
import { logoMotionSvg } from "@/lib/engine/motion";
import { composeAsset } from "@/lib/engine/compose";
import { SPECS } from "@/lib/engine/specs";
import { catalogItem, statusOf } from "@/lib/tiers";

export const maxDuration = 300; // Veo clips take one to three minutes

/** Generates one catalog asset on demand: text (markdown), image (mockup) or sound (music). Plan-gated. */
export async function POST(req: Request) {
  const p = z.object({ brief: BriefSchema, narrativeId: z.string(), itemId: z.string(), note: z.string().max(2000).optional() }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.message }, { status: 400 });
  const { brief: b, narrativeId, itemId, note } = p.data;
  const n = b.narratives.find((x) => x.id === narrativeId);
  const item = catalogItem(itemId);
  if (!n || !item) return Response.json({ error: "not found" }, { status: 404 });
  if (statusOf(item, b.plan ?? "basic") !== "open") return Response.json({ error: "This asset is not in your plan." }, { status: 403 });
  if (!hasLLM()) return Response.json({ error: "The live engine is not available here." }, { status: 503 });
  const at = new Date().toISOString();
  const look = `Brand "${b.name}": ${b.input.describe}. Direction: ${n.title}, ${n.howWeLook}. Palette: ${n.palette.map((c) => `${c.name} ${c.hex}`).join(", ")}. Fonts: ${n.fonts.display} and ${n.fonts.text}. Tagline: "${n.tagline}".`;
  try {
    if (item.kind === "text") {
      const r = await writeAsset(b, n, item.name, item.ask!, note);
      return Response.json({ md: r.md, model: r.model, at });
    }
    if (item.kind === "image" && SPECS[item.id]) {
      const r = await composeAsset(b, n, item.id, item.name, note);
      return Response.json({ urls: r.urls, url: r.urls[0]?.url, model: r.model, at });
    }
    if (item.kind === "image") {
      const r = await makeImage(`${item.ask} ${look} ${note ?? ""} High quality, no gibberish text, no watermark.`, `catalog/${b.id}-${item.id}-${Date.now()}`);
      return Response.json({ url: r.url, model: r.model, at });
    }
    if (item.kind === "sound") {
      const r = await makeSound(`${item.ask}. Feeling: ${n.emotion}. ${note ?? ""}`, `catalog/${b.id}-${item.id}-${Date.now()}`, "music", item.id === "music" ? 30 : 15);
      return Response.json({ url: r.url, model: r.model, at });
    }
    if (item.kind === "video") {
      const path = `catalog/${b.id}-${item.id}-${Date.now()}`;
      const secs = item.id === "intro" ? 8 : 4;
      try {
        const r = await makeVideo(`${item.ask} ${look} ${note ?? ""}`, path, secs);
        return Response.json({ url: r.url, model: r.model, at });
      } catch (e) {
        // No Veo on this key (or it failed): animate the real lockup as SVG so the asset is never broken.
        console.error("veo unavailable, svg motion fallback", e instanceof Error ? e.message.slice(0, 200) : e);
        const svg = await logoMotionSvg(b, n, secs);
        const url = await storeFile(path, new TextEncoder().encode(svg), "image/svg+xml");
        return Response.json({ url, model: "SVG motion from your logo (video model unavailable)", at });
      }
    }
    return Response.json({ error: "No generator for this asset yet." }, { status: 400 });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message.slice(0, 300) : String(e) }, { status: 500 });
  }
}
