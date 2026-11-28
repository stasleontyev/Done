import type { StyleRef } from "../arena";

// Refero (refero.design): real product and website screens, over its remote MCP server. Token in REFERO_TOKEN.
const URL_ = "https://api.refero.design/mcp";

function parse(text: string): { result?: { content?: { type: string; text?: string }[]; structuredContent?: unknown }; error?: { message: string } } {
  const t = text.trim();
  if (t.startsWith("{")) return JSON.parse(t);
  const data = t.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).filter(Boolean).pop();
  return data ? JSON.parse(data) : {};
}

async function rpc(body: object, session?: string) {
  const r = await fetch(URL_, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.REFERO_TOKEN}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream",
      ...(session ? { "Mcp-Session-Id": session } : {}),
    },
    body: JSON.stringify(body), signal: AbortSignal.timeout(12000),
  });
  if (!r.ok && r.status !== 202) throw new Error(`refero ${r.status}`);
  return { session: r.headers.get("mcp-session-id") ?? session, text: r.status === 202 ? "" : await r.text() };
}

type Screen = { thumbnail_url?: string; preview_url?: string; refero_url?: string; page_url?: string; site?: { name?: string } | string; app?: { name?: string } | string; background_url?: string; name?: string };

/** Web screens (and site cards) that match the query. */
export async function searchRefero(query: string, tool: "refero_search_screens" | "refero_search_site" | "refero_search_styles" = "refero_search_screens"): Promise<{ refs: StyleRef[]; error?: string }> {
  if (!process.env.REFERO_TOKEN) return { refs: [], error: "refero: no REFERO_TOKEN" };
  try {
    const init = await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "done", version: "1.0" } } });
    await rpc({ jsonrpc: "2.0", method: "notifications/initialized" }, init.session ?? undefined).catch(() => undefined);
    const args = { query, ...(tool === "refero_search_screens" ? { platform: "web" } : {}) };
    const res = parse((await rpc({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: tool, arguments: args } }, init.session ?? undefined)).text);
    if (res.error) return { refs: [], error: `refero ${res.error.message}` };
    const text = res.result?.content?.find((c) => c.type === "text")?.text ?? "{}";
    let raw: unknown = res.result?.structuredContent;
    if (!raw) { try { raw = JSON.parse(text); } catch { raw = { records: [...text.matchAll(/https:\/\/[^\s)"']+\.(?:png|jpe?g|webp)(?:\?[^\s)"']*)?/gi)].map((m) => ({ thumbnail_url: m[0] })) }; } }
    const records = ((raw as { records?: Screen[] }).records ?? []);
    const nameOf = (x: Screen) => (typeof x.site === "string" ? x.site : x.site?.name) ?? (typeof x.app === "string" ? x.app : x.app?.name) ?? x.name ?? "";
    const refs = records
      .map((x) => ({ url: x.thumbnail_url ?? x.preview_url ?? x.background_url ?? "", title: nameOf(x), link: x.refero_url ?? x.page_url, source: "refero" }))
      .filter((x) => x.url.startsWith("https://"));
    return refs.length ? { refs } : { refs, error: "refero empty" };
  } catch (e) { return { refs: [], error: `refero ${e instanceof Error ? e.message : e}` }; }
}
