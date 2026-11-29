import { generateText } from "ai";
import { searchSavee } from "@/lib/refs/savee";
import { searchTavilyImages } from "@/lib/refs/tavily";
import { connection } from "next/server";
import { hasLLM } from "@/lib/engine/llm";
import { blobCheck } from "@/lib/db";
import { searchArena } from "@/lib/arena";
import { searchRefero } from "@/lib/refs/refero";
import { geminiHealth } from "@/lib/engine/gemini";

/** Which integrations are live. Makes one tiny model call to prove the AI Gateway works. */
export async function GET() {
  await connection();
  let llm: string = "off";
  if (hasLLM()) {
    try {
      const t0 = Date.now();
      const r = await generateText({ model: "anthropic/claude-haiku-5.5", prompt: "Reply with the single word: ok", maxOutputTokens: 5 });
      llm = `ok (${r.text.trim()}, ${Date.now() - t0} ms)`;
    } catch (e) { llm = `error: ${e instanceof Error ? e.message.slice(0, 300) : String(e)}`; }
  }
  return Response.json({
    commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7), env: process.env.VERCEL_ENV ?? "local",
    llm,
    auth: process.env.AI_GATEWAY_API_KEY ? "api key" : process.env.VERCEL === "1" ? "vercel oidc" : "none",
    blob: !!process.env.BLOB_READ_WRITE_TOKEN ? await blobCheck() : false,
    gemini: await geminiHealth(),
    tavily: process.env.TAVILY_API_KEY ? await fetch("https://api.tavily.com/search", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${process.env.TAVILY_API_KEY}` }, body: JSON.stringify({ query: "brand identity agency pricing", max_results: 1 }), signal: AbortSignal.timeout(10000) })
      .then(async (r) => (r.ok ? "ok" : `error ${r.status}: ${(await r.text()).slice(0, 120)}`)).catch((e) => `error: ${e instanceof Error ? e.message : e}`) : "no TAVILY_API_KEY",
    gradium: process.env.GRADIUM_API_KEY ? "key set (TTS brand voice + STT voice input)" : "no GRADIUM_API_KEY (brand voice and voice input off)",
    savee: process.env.SAVEE_TOKEN ? await searchSavee("minimal branding", 5).then((r) => (r.refs.length ? `ok (${r.refs.length})` : r.error ?? "empty")) : "no SAVEE_TOKEN",
    behance_pinterest: process.env.TAVILY_API_KEY ? await searchTavilyImages("minimal branding").then((r) => (r.refs.length ? `ok (${r.refs.length})` : r.error ?? "empty")) : "no TAVILY_API_KEY",
    refero: await searchRefero("fintech landing").then((r) => (r.refs.length ? `ok (${r.refs.length})` : `error: ${r.error}`)),
    arena: await searchArena("minimal brand identity", 5).then((r) => (r.refs.length ? `ok (${r.refs.length})` : `error: ${r.error}`)),
  });
}
