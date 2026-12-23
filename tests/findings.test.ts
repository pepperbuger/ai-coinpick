import { test } from "node:test";
import assert from "node:assert/strict";
import { agreementGap, longestTop, surfaceRanking } from "../lib/findings";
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

test("6곳이 모두 부른 코인과 한 곳만 부른 코인의 다음 주 평균을, 둘 다 있는 주끼리만 비교한다", () => {
  const picks = [
    ...ALL.map((s) => pick(W1, s, "ETH", ...(s === "claude" ? ["SOL"] : []))),
    ...ALL.map((s) => pick(W2, s, "ETH")), // 한 곳만 부른 코인이 없는 주는 뺀다
  ];
  assert.deepEqual(agreementGap(picks, returns, ["q"]), {
    all: { count: 1, meanPct: 10 }, single: { count: 1, meanPct: -20 }, weeks: [W1], questions: ["q"],
  });
});

test("가장 여러 주 연속으로 제일 많은 AI가 부른 코인과 그 기간 수익률을 찾는다", () => {
  const picks = [
    pick(W1, "claude", "ETH", "SOL"), pick(W1, "gemini", "ETH"),
    pick(W2, "claude", "SOL", "ETH"), pick(W2, "gemini", "ETH"),
  ];
  const r = longestTop(picks, returns, ["q"])!;
  assert.equal(r.ticker, "ETH");
  assert.equal(r.weeks, 2);
  assert.equal(r.fromWeek, W1);
  assert.equal(r.toWeek, W2);
  assert.ok(Math.abs(r.returnPct - 21) < 1e-9);
  assert.ok(Math.abs(r.bitcoinPct - 10) < 1e-9);
  assert.deepEqual(r.tiedWith, []);

  // 다른 질문에서 똑같이 오래 이어진 코인은 함께 알려 준다
  const other = [pick(W1, "claude", "SOL"), pick(W2, "claude", "SOL")].map((p) => ({ ...p, question: "q2" }));
  const tied = longestTop([...picks, ...other], returns, ["q", "q2"])!;
  assert.equal(tied.ticker, "SOL");
  assert.deepEqual(tied.tiedWith, [{ question: "q", ticker: "ETH" }]);
});

test("AI별로 매주 픽을 같은 금액씩 산 주간 수익률을 평균해 순위를 매기고, 살 코인이 없는 주는 뺀다", () => {
  const picks = [pick(W1, "claude", "ETH", "SOL"), pick(W2, "claude", "ETH"), pick(W1, "gemini"), pick(W2, "gemini", "SOL")];
  assert.deepEqual(
    surfaceRanking(picks, returns, ["q"]).map((r: any) => [r.surface, r.meanPct, r.samples]),
    [["claude", 2.5, 2], ["gemini", 0, 1]],
  );
});
