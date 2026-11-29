import { checkDirection, repairPalette } from "../validate";
import { ENGINE_STEPS, type Brief, type Narrative, type EngineEvent, type EngineStep } from "../brief";
import { MOCK_KEYWORDS, mockMatrix, mockNarratives, mockPersonas, mockResearch, mockRules } from "../mock";
import * as llm from "./llm";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const title = (k: EngineStep) => ENGINE_STEPS.find((s) => s.key === k)!.title;
const start = (step: EngineStep): EngineEvent => ({ type: "step", step, status: "start", title: title(step) });
const done = (step: EngineStep, extra: { detail?: string; data?: unknown } = {}): EngineEvent => ({ type: "step", step, status: "done", title: title(step), ...extra });

/**
 * Engine pipeline. Each step writes into the brief and emits events for the feed.
 * Uses Claude via AI Gateway when a key is present; otherwise (or on error) falls back to stubs,
 * so the path never breaks during a demo.
 */
export type Phase = "strategy" | "directions" | "all";

export async function* runEngine(brief: Brief, phase: Phase = "all"): AsyncGenerator<EngineEvent> {
  const b: Brief = { ...brief, status: "generating" };
  const live = llm.hasLLM();

  // Resume: a previous run that broke off (e.g. mobile Safari dropped the stream) left a checkpoint.
  const resumed = !!(b.matrix && b.keywords.length && b.personas.length && b.axes);
  if (resumed) {
    yield done("research", { detail: b.research });
    yield done("personas", { data: b.personas });
    yield done("matrix", { data: b.matrix });
    yield done("mindmap", { data: b.keywords });
  } else {
  yield start("research");
  b.research = live ? await llm.research(b).catch(() => mockResearch(b.input)) : (await sleep(900), mockResearch(b.input));
  yield done("research", { detail: b.research });

  yield start("personas");
  // Live runs never fall back to stub strategy: a failure is reported with its reason and can be retried.
  const s = live ? await llm.strategy(b).catch((e) => { throw new Error(`Strategy failed: ${e instanceof Error ? e.message : e}`); }) : (await sleep(900), null);
  const d = b.draft;
  b.personas = d?.chosenAudiences.length ? d.chosenAudiences : s?.personas ?? mockPersonas();
  yield done("personas", { data: b.personas });

  yield start("matrix");
  if (!live) await sleep(700);
  b.matrix = s?.matrix ?? mockMatrix();
  if (d?.values.length) b.matrix = { ...b.matrix, values: d.values };
  if (d?.onlyness) b.matrix = { ...b.matrix, onlyness: d.onlyness };
  if (d?.purpose) b.matrix = { ...b.matrix, purpose: d.purpose };
  if (b.input.needName && !b.name.trim() && s?.nameIdeas.length) b.name = s.nameIdeas[0];
  yield done("matrix", { data: b.matrix });

  yield start("positioning");
  if (!live) await sleep(600);
  b.positioning = s?.positioningNote ?? "Modern · Playful · Minimal, with a functional core.";
  yield done("positioning", { detail: b.positioning });

  yield start("mindmap");
  if (!live) await sleep(600);
  b.keywords = s?.keywords ?? MOCK_KEYWORDS;
  b.axes = s?.axes ?? { modern: 0, playful: 0, organic: 0, minimal: 0, emotional: 0, practical: 0 };
  yield done("mindmap", { data: b.keywords });
  yield { type: "checkpoint", brief: { ...b } };
  }

  // Strategy is reviewed and approved by the user before any direction is drawn.
  if (phase === "strategy") {
    b.status = "review";
    yield { type: "brief", brief: b };
    return;
  }

  yield start("narratives");
  b.narratives = live
    ? await llm.narratives(b, b.axes!).catch((e) => { throw new Error(`Directions failed: ${e instanceof Error ? e.message : e}`); })
    : (await sleep(1200), mockNarratives(b.name));
  yield done("narratives", { data: b.narratives.map((n) => n.title) });
  b.rules = mockRules(b.narratives[0]);
  yield { type: "checkpoint", brief: { ...b, status: "narratives" } };

  yield start("visuals");
  // Logos and mockups are drawn per direction on the directions page (/api/mark, /api/mockups), each with its own time budget.
  if (!live) await sleep(600);
  yield done("visuals");

  // Quality gate: measure every direction, repair what code can fix, give copy one rewrite round, keep the rest for a human.
  yield start("quality");
  b.narratives = await Promise.all(b.narratives.map(async (n) => {
    const { palette } = repairPalette(n);
    let m: Narrative = { ...n, palette };
    const copy = checkDirection(b, m).checks.filter((c) => (c.id === "voice-slop" || c.id === "voice-banned" || c.id === "voice-tagline") && c.level !== "pass");
    if (live && copy.length) m = { ...m, ...(await llm.rewriteCopy(b, m, copy.map((c) => c.msg)).catch(() => ({}))) };
    return m;
  }));
  yield done("quality", { data: b.narratives.map((n) => `${n.title}: ${checkDirection(b, n).score}`) });

  b.status = "narratives";
  yield { type: "brief", brief: b };
}

/** Rules for the chosen narrative (called when the user picks one). */
export async function rulesFor(b: Brief, nid: string) {
  const n = b.narratives.find((x) => x.id === nid) ?? b.narratives[0];
  if (!llm.hasLLM()) return mockRules(n);
  return llm.rules(b, n).catch(() => mockRules(n));
}
