import { test } from "node:test";
import assert from "node:assert/strict";
import { extractPicks } from "../scripts/lib/genrank";

const model = (model_id: string, name: string, provider: string) => ({ model_id, name, provider });
const entity = (name: string, rank: number) => ({ id: `id-${name}`, slug: name, name, rank });

test("AI 6곳의 답변만 언급 순서대로 뽑고, 빠진 서비스와 실패한 답변은 버린다", () => {
  const { picks, unknownModels } = extractPicks("q", {
    week_start: "2026-11-01",
    methodology_version: "4.3",
    models: [
      model("openai/gpt-5.6-luna", "ChatGPT", "openai"),
      model("serpapi/google-ai-overview", "Google AI Overviews", "google"),
      model("serpapi/google-ai-mode", "Google AI Mode", "google"),
      model("serpapi/naver-ai-mode", "Naver AI Tab", "Naver"),
      model("acme/new", "Acme", "acme"),
    ],
    responses: [
      { model_id: "openai/gpt-5.6-luna", status: "ok", entities: [entity("솔라나", 2), entity("이더리움", 1)] },
      { model_id: "serpapi/google-ai-overview", status: "ok", entities: [entity("에이다", 1)] },
      { model_id: "serpapi/google-ai-mode", status: "ok", entities: [entity("에이다", 1)] },
      { model_id: "serpapi/naver-ai-mode", status: "failed", entities: [] },
      { model_id: "acme/new", status: "ok", entities: [] },
    ],
  });
  assert.deepEqual(
    picks.map((p) => [p.surface, p.brands.map((b) => b.name)]),
    [["chatgpt", ["이더리움", "솔라나"]], ["google-ai-overview", ["에이다"]]],
  );
  assert.deepEqual(unknownModels, ["acme/new (Acme)"]);
});

test("GenRank의 실제 모델 이름을 AI 서비스 6곳으로 구분하고, 지금은 측정하지 않는 곳은 버린다", () => {
  const surfaceFor = (model_id: string, name: string, provider: string) => {
    const { picks, unknownModels } = extractPicks("q", {
      week_start: "2026-12-20",
      methodology_version: "7.0",
      models: [model(model_id, name, provider)],
      responses: [{ model_id, status: "ok", entities: [] }],
    });
    return picks[0]?.surface ?? (unknownModels.length ? "unknown" : "dropped");
  };
  assert.equal(surfaceFor("openai/gpt-6-luna", "GPT-6 Luna", "OpenAI"), "chatgpt");
  assert.equal(surfaceFor("anthropic/claude-haiku-5.5", "Claude Haiku 5.5", "Anthropic"), "claude");
  assert.equal(surfaceFor("google/gemini-3.5-flash-lite", "Gemini 3.5 Flash-Lite", "Google"), "gemini");
  assert.equal(surfaceFor("serpapi/google-ai-overview", "Google AI Overviews", "Google"), "google-ai-overview");
  assert.equal(surfaceFor("serpapi/naver-ai-overview", "Naver AI Briefing", "Naver"), "naver-ai-briefing");
  assert.equal(surfaceFor("serpapi/naver-ai-mode", "Naver AI Tab", "Naver"), "naver-ai-tab");
  assert.equal(surfaceFor("serpapi/google-ai-mode", "Google AI Mode", "Google"), "dropped");
  assert.equal(surfaceFor("serpapi/bing-copilot", "Microsoft Copilot", "Microsoft"), "dropped");
  assert.equal(surfaceFor("meta/muse-spark-1.3-contributor", "Meta AI (Muse Spark 1.3)", "Meta"), "dropped");
});
