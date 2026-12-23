import { addDays } from "./dates";
import { chosenCoins, coinKey, tallyCoins } from "./score";
import { SURFACES } from "./surfaces";
import type { Pick, SurfaceId, WeeklyReturn } from "./types";

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function index(picks: Pick[], returns: WeeklyReturn[]) {
  return {
    pctOf: new Map(returns.map((r) => [`${r.ticker}|${r.week}`, r.weeklyReturnPct])),
    weeks: [...new Set(picks.map((p) => p.week))].sort(),
  };
}

export type AgreementGap = {
  all: { count: number; meanPct: number };
  single: { count: number; meanPct: number };
  weeks: string[];
  questions: string[];
};

/** 6곳이 모두 부른 코인과 한 곳만 부른 코인의 다음 한 주 수익률. 같은 질문·같은 주에 둘 다 있을 때만 센다 */
export function agreementGap(picks: Pick[], returns: WeeklyReturn[], questions: string[]): AgreementGap | null {
  const { pctOf, weeks } = index(picks, returns);
  const all: number[] = [];
  const single: number[] = [];
  const usedWeeks = new Set<string>();
  const usedQuestions = new Set<string>();
  for (const question of questions) {
    for (const week of weeks) {
      const tally = tallyCoins(picks, question, week);
      const pcts = (n: number) =>
        tally.filter((t) => t.surfaces.length === n).flatMap((t) => pctOf.get(`${t.coin.ticker}|${week}`) ?? []);
      const [a, s] = [pcts(SURFACES.length), pcts(1)];
      if (a.length === 0 || s.length === 0) continue;
      all.push(...a);
      single.push(...s);
      usedWeeks.add(week);
      usedQuestions.add(question);
    }
  }
  if (all.length === 0) return null;
  return {
    all: { count: all.length, meanPct: mean(all) },
    single: { count: single.length, meanPct: mean(single) },
    weeks: [...usedWeeks].sort(),
    questions: [...usedQuestions],
  };
}

export type LongestTop = {
  question: string;
  ticker: string;
  name: string;
  genrankSlug: string | null;
  weeks: number;
  fromWeek: string;
  toWeek: string;
  /** 수익률을 잰 마지막 일요일 */
  pricedTo: string;
  returnPct: number;
  bitcoinPct: number;
  /** 똑같이 오래 이어진 다른 질문의 코인 */
  tiedWith: { question: string; ticker: string }[];
};

/**
 * 한 질문에서 매주 가장 많은 AI가 부른 코인(같으면 앞에서 부른 코인)을 골라, 가장 오래 이어진 것을 찾는다.
 * 기간이 같으면 비트코인과 차이가 큰 쪽을 앞세우고 나머지는 tiedWith에 남긴다.
 */
export function longestTop(picks: Pick[], returns: WeeklyReturn[], questions: string[]): LongestTop | null {
  const { pctOf, weeks } = index(picks, returns);
  const grow = (ticker: string, run: string[]) =>
    (run.reduce((v, w) => v * (1 + (pctOf.get(`${ticker}|${w}`) ?? 0) / 100), 1) - 1) * 100;

  const runs: LongestTop[] = [];
  for (const question of questions) {
    let run: { key: string; weeks: string[] } | null = null;
    for (const week of weeks) {
      const top = tallyCoins(picks, question, week)[0]?.coin;
      const key = top ? coinKey(top) : "";
      run = run && run.key === key ? { key, weeks: [...run.weeks, week] } : { key, weeks: [week] };
      const priced = run.weeks.filter((w) => pctOf.has(`${top?.ticker}|${w}`));
      if (!top?.ticker || priced.length === 0) continue;
      runs.push({
        question,
        ticker: top.ticker,
        name: top.name,
        genrankSlug: top.genrankSlug,
        weeks: run.weeks.length,
        fromWeek: run.weeks[0]!,
        toWeek: week,
        pricedTo: addDays(priced.at(-1)!, 7),
        returnPct: grow(top.ticker, priced),
        bitcoinPct: grow("BTC", priced),
        tiedWith: [],
      });
    }
  }
  const gap = (r: LongestTop) => Math.abs(r.returnPct - r.bitcoinPct);
  const [best, ...rest] = runs.sort((a, b) => b.weeks - a.weeks || gap(b) - gap(a));
  if (!best) return null;
  const tiedWith = rest.filter((r) => r.weeks === best.weeks).map(({ question, ticker }) => ({ question, ticker }));
  return { ...best, tiedWith };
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
