import { CONSENSUS_MIN, chosenCoins, tallyCoins } from "./score";
import { SURFACES } from "./surfaces";
import type { Pick, SurfaceId, WeeklyReturn } from "./types";

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function index(picks: Pick[], returns: WeeklyReturn[]) {
  return {
    pctOf: new Map(returns.map((r) => [`${r.ticker}|${r.week}`, r.weeklyReturnPct])),
    weeks: [...new Set(picks.map((p) => p.week))].sort(),
  };
}

export type RiseRate = {
  all: { count: number; rose: number };
  market: { count: number; rose: number };
  weeks: string[];
  questions: string[];
};

/** 6곳이 모두 부른 코인이 한 주 뒤 오른 비율과, 같은 주 업비트 전체 코인의 비율. 여러 질문에 나와도 한 주에 한 번만 센다 */
export function riseRate(picks: Pick[], returns: WeeklyReturn[], questions: string[]): RiseRate | null {
  const { pctOf, weeks } = index(picks, returns);
  const pctByCall = new Map<string, number>();
  const usedWeeks = new Set<string>();
  const usedQuestions = new Set<string>();
  for (const question of questions) {
    for (const week of weeks) {
      for (const { coin, surfaces } of tallyCoins(picks, question, week)) {
        const key = `${coin.ticker}|${week}`;
        const pct = pctOf.get(key);
        if (surfaces.length < SURFACES.length || pct === undefined) continue;
        pctByCall.set(key, pct);
        usedWeeks.add(week);
        usedQuestions.add(question);
      }
    }
  }
  if (pctByCall.size === 0) return null;
  const count = (pcts: number[]) => ({ count: pcts.length, rose: pcts.filter((p) => p > 0).length });
  return {
    all: count([...pctByCall.values()]),
    market: count(returns.filter((r) => usedWeeks.has(r.week)).map((r) => r.weeklyReturnPct)),
    weeks: [...usedWeeks].sort(),
    questions: [...usedQuestions],
  };
}

export type StubbornCalls = {
  /** 여러 AI가 부른 뒤 한 주에 dropPct% 넘게 빠진 횟수 */
  drops: number;
  /** 그중 다음 주에도 같은 질문에서 여러 AI가 또 부른 횟수 */
  again: number;
  /** 견줄 기준: 그만큼 빠지지 않은 코인은 얼마나 또 불렸나 */
  calm: { count: number; again: number };
  dropPct: number;
  /** 또 불린 것 중 가장 크게 빠진 코인 */
  worst: { ticker: string; genrankSlug: string | null; question: string; week: string; pct: number; before: number; after: number } | null;
  weeks: string[];
  questions: string[];
};

/** AI 여럿이 부른 코인이 크게 빠졌을 때, 다음 주 답에서 빠졌는지 그대로 남았는지 */
export function stubbornCalls(picks: Pick[], returns: WeeklyReturn[], questions: string[], dropPct: number): StubbornCalls | null {
  const { pctOf, weeks } = index(picks, returns);
  const calm = { count: 0, again: 0 };
  let [drops, again] = [0, 0];
  let worst: StubbornCalls["worst"] = null;
  const usedWeeks = new Set<string>();
  const usedQuestions = new Set<string>();
  for (const question of questions) {
    weeks.slice(0, -1).forEach((week, i) => {
      const nextWeek = weeks[i + 1]!;
      const next = new Map(tallyCoins(picks, question, nextWeek).map((t) => [t.coin.ticker, t.surfaces.length]));
      for (const { coin, surfaces } of tallyCoins(picks, question, week)) {
        const pct = pctOf.get(`${coin.ticker}|${week}`);
        if (!coin.ticker || surfaces.length < CONSENSUS_MIN || pct === undefined) continue;
        const after = next.get(coin.ticker) ?? 0;
        if (pct > -dropPct) {
          calm.count++;
          if (after >= CONSENSUS_MIN) calm.again++;
          continue;
        }
        drops++;
        usedWeeks.add(week).add(nextWeek);
        usedQuestions.add(question);
        if (after < CONSENSUS_MIN) continue;
        again++;
        if (!worst || pct < worst.pct) {
          worst = { ticker: coin.ticker, genrankSlug: coin.genrankSlug, question, week, pct, before: surfaces.length, after };
        }
      }
    });
  }
  return drops > 0 ? { drops, again, calm, dropPct, worst, weeks: [...usedWeeks].sort(), questions: [...usedQuestions] } : null;
}

export type SurfaceScore = { surface: SurfaceId; meanPct: number; samples: number };

/** AI마다 "그 주 픽을 같은 금액씩 사서 한 주 보유"한 수익률을 질문·주별로 평균. 높은 순 */
export function surfaceRanking(picks: Pick[], returns: WeeklyReturn[], questions: string[]): SurfaceScore[] {
  const { pctOf, weeks } = index(picks, returns);
  return SURFACES.flatMap(({ id }) => {
    const results = questions.flatMap((question) =>
      weeks.flatMap((week) => {
        const pcts = chosenCoins({ question, surface: id }, picks, week).flatMap(
          (c) => pctOf.get(`${c.ticker}|${week}`) ?? [],
        );
        return pcts.length > 0 ? mean(pcts) : [];
      }),
    );
    return results.length > 0 ? [{ surface: id, meanPct: mean(results), samples: results.length }] : [];
  }).sort((a, b) => b.meanPct - a.meanPct);
}
