# Done — brand as software

Done turns a company into a brand that people **and agents** can use. Not "click and get a logo", but a commitment: who our customers are, what they want, what they believe, and what we promise them. The engine runs a real brand-strategy method in the background (personas, benchmarking, Neumeier's Brand Commitment Matrix, character maps, mindmap) and returns three brand narratives. The chosen narrative unfolds into a living guidebook with machine-readable rules, served to any agent over MCP and enforced by a brand manager.

Built for the Qontext "Brand as Software" track.

## Flow

```
Landing → Create brand (one screen) → Engine feed → 3 narratives → Paywall (stub) → Cabinet
                                                                     ├─ Overview
                                                                     ├─ Assets (guidebook)
                                                                     ├─ Brand manager (validation)
                                                                     ├─ Tools
                                                                     └─ Integrations (MCP, exports)
```

## Run locally

```bash
npm install
cp .env.example .env.local   # add keys
npm run dev
```

Without keys the engine runs on stub data, so the whole path is clickable.

## Environment

| Variable | What for |
|---|---|
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway: Claude for the engine and brand manager, Gemini for images and vision |
| `TAVILY_API_KEY` | Market and company research during onboarding (optional) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob: server-side brand storage, read by the MCP server (added automatically when you create a Blob store) |
| `ARENA_TOKEN` | Are.na: style references in onboarding |
| `SAVEE_TOKEN` | Savee API: style references (20 req / 5 min) |
| `REFERO_TOKEN` | Refero MCP: product UI references |
| `GEMINI_API_KEY` | Optional. Gemini straight from AI Studio (art director review, Nano Banana images, Gemini directions); falls back to the gateway |
| `GRADIUM_API_KEY` | Gradium: brand voice (TTS) and voice input in onboarding (STT) |
| `ENGINE_MODEL` / `NARRATIVE_MODEL` | Optional overrides. Defaults: `anthropic/claude-sonnet-5.5` / `anthropic/claude-opus-5.5` |

## Use your brand from an agent (MCP)

Every brand gets an MCP endpoint at `/api/mcp/<brandId>` (Streamable HTTP).

```bash
claude mcp add --transport http my-brand https://<deploy>/api/mcp/<brandId>
```

| Tool | What it does |
|---|---|
| `get_brand_context` | Full brand.md: matrix, narrative, tokens, rules |
| `get_guidelines(section)` | Rules for Voice & Tone, Color, Typography, Logo, Imagery |
| `get_tokens(format)` | DTCG JSON or CSS theme |
| `get_assets(type)` | Palette, fonts, logo usage |
| `check_asset(content, channel)` | Brand manager: score, violations with rule id and matrix cell, fixed version, `needsHuman` flag |

## Architecture

- Next.js (App Router) on Vercel, Tailwind.
- `src/lib/brief.ts`: the **Brand Brief** schema (Zod), the single source of truth for a brand.
- `src/lib/engine/`: the engine pipeline, streamed to the UI as NDJSON events (`/api/engine`).
- `src/lib/check.ts` + `/api/check`: brand manager. Exact checks (palette distance, banned words) + LLM judgment against narrative rules and matrix cells.
- `src/lib/engine/llm.ts`: the strategy method as structured-output calls (research → strategy → narratives → marks → rules).
- `src/lib/manager.ts`: brand manager = deterministic checks + Claude judgment, with human escalation.
- `src/app/api/mcp/[id]`: MCP server per brand (`mcp-handler`).
- `src/lib/brandmd.ts`, `src/lib/tokens.ts`: exports (`brand.md`, `SKILL.md`, DTCG tokens, CSS theme).
- `src/lib/db.ts`: storage on Vercel Blob (in-memory fallback in dev).

```
Create brand ──▶ /api/engine (NDJSON stream)
                  research (Tavily + Claude)
                  strategy: personas, matrix, axes, keywords (Claude, Zod schema)
                  narratives ×3 (Claude Opus)
                  marks ×3 (SVG, sanitized)
             ──▶ choose narrative ──▶ /api/rules (machine-readable rules)
             ──▶ Blob ◀── /api/mcp/[id] ◀── Claude / Cursor / any agent
                          └─ check_asset ──▶ brand manager (exact + judgment)
```

_Work in progress for the hackathon. Docs, architecture diagram and STAR case study land before submission._
