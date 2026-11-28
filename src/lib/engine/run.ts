import { ENGINE_STEPS, type Brief, type EngineEvent, type EngineStep } from "../brief";
import { MOCK_KEYWORDS, mockMatrix, mockNarratives, mockPersonas, mockResearch, mockRules } from "../mock";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const title = (k: EngineStep) => ENGINE_STEPS.find((s) => s.key === k)!.title;

/**
 * Engine pipeline. Each step writes into the brief and emits events for the feed.
 * Stubs now; each step is swapped for a real generator one by one.
 */
export async function* runEngine(brief: Brief): AsyncGenerator<EngineEvent> {
  const b: Brief = { ...brief, status: "generating" };

  yield { type: "step", step: "research", status: "start", title: title("research") };
  await sleep(900);
  b.research = mockResearch(b.input);
  yield { type: "step", step: "research", status: "done", title: title("research"), detail: b.research };

  yield { type: "step", step: "personas", status: "start", title: title("personas") };
  await sleep(900);
  b.personas = mockPersonas();
  yield { type: "step", step: "personas", status: "done", title: title("personas"), data: b.personas };

  yield { type: "step", step: "matrix", status: "start", title: title("matrix") };
  await sleep(900);
  b.matrix = mockMatrix();
  yield { type: "step", step: "matrix", status: "done", title: title("matrix"), data: b.matrix };

  yield { type: "step", step: "positioning", status: "start", title: title("positioning") };
  await sleep(700);
  yield { type: "step", step: "positioning", status: "done", title: title("positioning"), detail: "Modern · Playful · Minimal, with a functional core." };

  yield { type: "step", step: "mindmap", status: "start", title: title("mindmap") };
  await sleep(700);
  b.keywords = MOCK_KEYWORDS;
  yield { type: "step", step: "mindmap", status: "done", title: title("mindmap"), data: b.keywords };

  yield { type: "step", step: "narratives", status: "start", title: title("narratives") };
  await sleep(1200);
  b.narratives = mockNarratives(b.name);
  yield { type: "step", step: "narratives", status: "done", title: title("narratives"), data: b.narratives.map((n) => n.title) };

  yield { type: "step", step: "visuals", status: "start", title: title("visuals") };
  await sleep(800);
  b.rules = mockRules(b.narratives[0]);
  yield { type: "step", step: "visuals", status: "done", title: title("visuals") };

  b.status = "narratives";
  yield { type: "brief", brief: b };
}
