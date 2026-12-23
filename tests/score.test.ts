import { test } from "node:test";
import assert from "node:assert/strict";
import { score, scoreCoins } from "../lib/score";
import type { Pick, PickCoin, SurfaceId, WeeklyReturn } from "../lib/types";

const Q = "promising-altcoins-ko";
const W1 = "2026-10-25";
const W2 = "2026-11-01";
const W3 = "2026-11-08";

const coin = (ticker: string | null, name = ticker ?? "없는코인"): PickCoin => ({
  name,
  genrankSlug: name.toLowerCase(),
  ticker,
});
const pick = (week: string, surface: SurfaceId, coins: PickCoin[]): Pick => ({ week, question: Q, surface, coins });
const ret = (ticker: string, week: string, weeklyReturnPct: number): WeeklyReturn => ({ ticker, week, weeklyReturnPct });
const near = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);

const returns = [
  ret("BTC", W1, 10), ret("BTC", W2, 0),
  ret("ETH", W1, 100), ret("ETH", W2, 50),
  ret("SOL", W1, -50), ret("SOL", W2, 0),
];

test("그대로 보유: 시작 주 픽을 같은 금액씩 사서 끝까지 들고 가고, 비트코인과 비교한다", () => {
  const picks = [pick(W1, "claude", [coin("ETH"), coin("SOL"), coin(null)]), pick(W2, "claude", [coin("SOL")])];
  const r = score({ question: Q, surface: "claude", startWeek: W1, amount: 1_000_000, rebalance: false }, { picks, returns });

  assert.equal(r.status, "ok");
  if (r.status !== "ok") return;
  // ETH 50만 → 100만 → 150만, SOL 50만 → 25만 → 25만
  near(r.value, 1_750_000);
  near(r.returnPct, 75);
  near(r.bitcoin.value, 1_100_000);
  near(r.vsBitcoinPctPoint, 65);
  assert.equal(r.weeksHeld, 2);
  assert.equal(r.endWeek, W3);
  assert.deepEqual(r.contributions.map((c) => c.ticker), ["ETH", "SOL"]);
  near(r.contributions[0]!.profit, 1_000_000);
  near(r.contributions[1]!.profit, -250_000);
  near(r.contributions[1]!.pctPoint, -25);
  assert.deepEqual(r.skipped.map((s) => s.reason), ["not-on-upbit"]);
  // 그래프용 주별 평가금: 산 날부터 마지막 일요일까지
  assert.deepEqual(r.series.map((p) => p.date), [W1, W2, W3]);
  assert.deepEqual(r.series.map((p) => Math.round(p.value)), [1_000_000, 1_250_000, 1_750_000]);
  assert.deepEqual(r.series.map((p) => Math.round(p.bitcoin)), [1_000_000, 1_100_000, 1_100_000]);
});

test("매주 갈아타기: 매주 그 주 픽으로 같은 금액씩 다시 사고, 새 픽이 없는 주는 그대로 든다", () => {
  const picks = [pick(W1, "claude", [coin("ETH"), coin("SOL")]), pick(W2, "claude", [coin("SOL"), coin("BTC")])];
  const input = { question: Q, surface: "claude" as const, startWeek: W1, amount: 1_000_000, rebalance: true };
  const r = score(input, { picks, returns });

  assert.equal(r.status, "ok");
  if (r.status !== "ok") return;
  // 1주차 125만, 2주차 SOL 0% + BTC 0% → 125만
  near(r.value, 1_250_000);
  near(r.contributions.reduce((sum, c) => sum + c.profit, 0), r.profit);

  const kept = score(input, { picks: [picks[0]!], returns });
  assert.ok(kept.status === "ok");
  near(kept.value, 1_750_000);
});

test("합의: 정한 수 이상의 AI가 부른 코인만 티커 기준으로 묶어 사고, 없으면 empty를 돌려준다", () => {
  const picks = [
    pick(W1, "claude", [coin("ETH", "이더리움"), coin("SOL")]),
    pick(W1, "gemini", [coin("ETH", "이더리움(ETH)")]),
  ];
  const base = { question: Q, surface: "consensus" as const, startWeek: W1, amount: 1_000_000, rebalance: false };

  const two = score({ ...base, consensusMin: 2 }, { picks, returns });
  assert.ok(two.status === "ok");
  assert.deepEqual(two.contributions.map((c) => c.ticker), ["ETH"]);
  near(two.value, 3_000_000);

  // 기본값은 3곳 이상
  assert.equal(score(base, { picks, returns }).status, "empty");
  const third = pick(W1, "chatgpt", [coin("ETH", "이더리움")]);
  const byDefault = score(base, { picks: [...picks, third], returns });
  assert.ok(byDefault.status === "ok");
  assert.deepEqual(byDefault.contributions.map((c) => c.ticker), ["ETH"]);
});

test("내 코인: 고른 코인을 같은 금액씩 사서 보유하고, 그 주에 상장 전인 코인은 뺀다", () => {
  const r = scoreCoins([coin("SOL"), coin("NEW")], { startWeek: W1, amount: 1_000_000 }, returns);
  assert.ok(r.status === "ok");
  near(r.value, 500_000);
  assert.deepEqual(r.skipped.map((s) => [s.name, s.reason]), [["NEW", "no-price"]]);
});
