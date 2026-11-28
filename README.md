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
| `TAVILY_API_KEY` | Market and company research during onboarding |

## Architecture

- Next.js (App Router) on Vercel, Tailwind.
- `src/lib/brief.ts`: the **Brand Brief** schema (Zod), the single source of truth for a brand.
- `src/lib/engine/`: the engine pipeline, streamed to the UI as NDJSON events (`/api/engine`).
- `src/lib/check.ts` + `/api/check`: brand manager. Exact checks (palette distance, banned words) + LLM judgment against narrative rules and matrix cells.
- `src/lib/brandmd.ts`: `brand.md` export, the full brand context for agents.

_Work in progress for the hackathon. Docs, architecture diagram and STAR case study land before submission._
