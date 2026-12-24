import { test } from "node:test";
import assert from "node:assert/strict";
import { riseRate, stubbornCalls, surfaceRanking } from "../lib/findings";
import type { Pick, SurfaceId, WeeklyReturn } from "../lib/types";

const W1 = "2026-10-25";
const W2 = "2026-11-01";
const ALL: SurfaceId[] = ["chatgpt", "claude", "gemini", "google-ai-overview", "naver-ai-briefing", "naver-ai-tab"];
const coins = (...ts: string[]) => ts.map((t) => ({ name: t, genrankSlug: t, ticker: t }));
const pick = (week: string, surface: SurfaceId, ...ts: string[]): Pick => ({ week, question: "q", surface, coins: coins(...ts) });
const returns: WeeklyReturn[] = [
  { ticker: "BTC", week: W1, weeklyReturnPct: 0 }, { ticker: "BTC", week: W2, weeklyReturnPct: 10 },
  { ticker: "ETH", week: W1, weeklyReturnPct: 10 }, { ticker: "ETH", week: W2, weeklyReturnPct: 10 },
  { ticker: "SOL", week: W1, weeklyReturnPct: -20 }, { ticker: "SOL", week: W2, weeklyReturnPct: 0 },
];

test("6곳이 모두 부른 코인이 한 주 뒤 오른 비율을, 같은 주 업비트 전체 코인과 견준다", () => {
  const picks = [
    ...ALL.map((s) => pick(W1, s, "ETH")),
    ...ALL.map((s) => ({ ...pick(W1, s, "ETH"), question: "q2" })), // 두 질문에서 불러도 한 번
    ...ALL.slice(1).map((s) => pick(W2, s, "SOL")), // 5곳만 부른 주는 뺀다
  ];
  assert.deepEqual(riseRate(picks, returns, ["q", "q2"]), {
    all: { count: 1, rose: 1 }, market: { count: 3, rose: 1 }, weeks: [W1], questions: ["q", "q2"],
  });
  assert.equal(riseRate([], returns, ["q"]), null);
});

test("3곳 이상이 부른 코인이 크게 빠진 뒤에도 같은 질문에서 다시 불렸는지 센다", () => {
  const three = ALL.slice(0, 3);
  const picks = [
    ...three.map((s) => pick(W1, s, "SOL", "ETH")),
    ...three.map((s) => pick(W2, s, "SOL")),
  ];
  // SOL은 20% 빠졌는데 또 불렸고, ETH는 올랐으므로 견줄 기준(calm)으로 센다. W2는 다음 주 답이 없다
  assert.deepEqual(stubbornCalls(picks, returns, ["q"], 10), {
    drops: 1, again: 1, calm: { count: 1, again: 0 }, dropPct: 10,
    worst: { ticker: "SOL", genrankSlug: "SOL", question: "q", week: W1, pct: -20, before: 3, after: 3 },
    weeks: [W1, W2], questions: ["q"],
  });
  assert.equal(stubbornCalls(picks, returns, ["q"], 30), null);
});

test("AI별로 매주 픽을 같은 금액씩 산 주간 수익률을 평균해 순위를 매기고, 살 코인이 없는 주는 뺀다", () => {
  const picks = [pick(W1, "claude", "ETH", "SOL"), pick(W2, "claude", "ETH"), pick(W1, "gemini"), pick(W2, "gemini", "SOL")];
  assert.deepEqual(
    surfaceRanking(picks, returns, ["q"]).map((r: any) => [r.surface, r.meanPct, r.samples]),
    [["claude", 2.5, 2], ["gemini", 0, 1]],
  );
});
