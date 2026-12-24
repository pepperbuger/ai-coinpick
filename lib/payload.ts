import type { Pick, WeeklyReturn } from "./types";

/** 브라우저로 보내는 데이터. 수익률은 용량을 줄이려고 주 순서대로 늘어놓는다 */
export type SitePayload = {
  /** 픽이 있는 주(오래된 순) */
  weeks: string[];
  returnWeeks: string[];
  returns: Record<string, (number | null)[]>;
  /** 업비트 한글 이름 */
  names: Record<string, string>;
  /** AI가 부른 코인의 GenRank 브랜드 slug. 여기 있는 코인만 /coin 페이지가 있다 */
  slugs: Record<string, string>;
  /** 주별로 부른 AI. 형식은 lib/ledger.ts의 packCalls */
  calls: Record<string, number[]>;
};

export type QuestionPicks = { question: string; picks: Pick[] };

export function packReturns(returns: WeeklyReturn[]): Omit<SitePayload, "weeks" | "names" | "slugs" | "calls"> {
  const returnWeeks = [...new Set(returns.map((r) => r.week))].sort();
  const packed: Record<string, (number | null)[]> = {};
  for (const r of returns) {
    (packed[r.ticker] ??= returnWeeks.map(() => null))[returnWeeks.indexOf(r.week)] = r.weeklyReturnPct;
  }
  return { returnWeeks, returns: packed };
}

export const unpackReturns = ({ returnWeeks, returns }: SitePayload): WeeklyReturn[] =>
  Object.entries(returns).flatMap(([ticker, values]) =>
    values.flatMap((v, i) => (v === null ? [] : { ticker, week: returnWeeks[i]!, weeklyReturnPct: v })),
  );
