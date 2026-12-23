import { addDays } from "./dates";
import type { Pick, PickCoin, SurfaceId, WeeklyReturn } from "./types";

/** 합의의 기본 기준: 그 주에 이 수 이상의 AI가 같이 부른 코인. 한두 곳이 빈 답을 주는 주가 있어 6곳 전부로 두지 않는다 */
export const CONSENSUS_MIN = 3;

export type ScoreInput = {
  question: string;
  surface: SurfaceId | "consensus";
  startWeek: string;
  /** 시작 금액(원) */
  amount: number;
  /** true면 매주 그 주 픽으로 갈아탐, false면 시작 주 픽을 끝까지 보유 */
  rebalance: boolean;
  consensusMin?: number;
};

export type SkippedCoin = {
  name: string;
  genrankSlug: string | null;
  /** no-price: 원화마켓에 있지만 그 주에는 아직 상장 전이라 살 수 없던 코인 */
  reason: "not-on-upbit" | "no-price";
};

export type Contribution = {
  ticker: string;
  name: string;
  /** 이 코인이 벌거나 깎은 금액(원). 모두 더하면 전체 손익 */
  profit: number;
  /** 시작 금액 대비 %p. 모두 더하면 전체 수익률 */
  pctPoint: number;
};

export type SeriesPoint = { date: string; value: number; bitcoin: number };

export type ScoreResult =
  | { status: "empty"; startWeek: string; skipped: SkippedCoin[] }
  | {
      status: "ok";
      startWeek: string;
      /** 평가 기준이 된 일요일 */
      endWeek: string;
      weeksHeld: number;
      value: number;
      profit: number;
      returnPct: number;
      bitcoin: { value: number; returnPct: number };
      vsBitcoinPctPoint: number;
      contributions: Contribution[];
      /** 산 날부터 마지막 일요일까지의 평가금 */
      series: SeriesPoint[];
      skipped: SkippedCoin[];
    };

export type ScoreData = { picks: Pick[]; returns: WeeklyReturn[] };

/** 수수료·슬리피지는 넣지 않은 순수 계산. 입력을 바꾸지 않는다. */
export function score(input: ScoreInput, data: ScoreData): ScoreResult {
  return simulate(input, data.returns, (week) => chosenCoins(input, data.picks, week));
}

/** 정해 둔 코인을 시작 주에 같은 금액씩 사서 끝까지 보유한 결과("내 코인"용) */
export function scoreCoins(
  coins: PickCoin[],
  input: { startWeek: string; amount: number },
  returns: WeeklyReturn[],
): ScoreResult {
  return simulate({ ...input, rebalance: false }, returns, () => coins);
}

function simulate(
  input: { startWeek: string; amount: number; rebalance: boolean },
  returns: WeeklyReturn[],
  coinsAt: (week: string) => PickCoin[],
): ScoreResult {
  const { startWeek, amount } = input;
  const factorOf = new Map(returns.map((r) => [`${r.ticker}|${r.week}`, 1 + r.weeklyReturnPct / 100]));
  const heldWeeks = returns
    .filter((r) => r.ticker === "BTC" && r.week >= startWeek)
    .map((r) => r.week)
    .sort();

  const names = new Map<string, string>();
  const skipped = new Map<string, SkippedCoin>();
  const buyable = (week: string): string[] => {
    const priced = factorOf.has(`BTC|${week}`);
    const tickers: string[] = [];
    for (const coin of coinsAt(week)) {
      const { name, genrankSlug, ticker } = coin;
      if (ticker && (!priced || factorOf.has(`${ticker}|${week}`))) {
        tickers.push(ticker);
        if (!names.has(ticker)) names.set(ticker, name);
      } else {
        skipped.set(coinKey(coin), { name, genrankSlug, reason: ticker ? "no-price" : "not-on-upbit" });
      }
    }
    return tickers;
  };

  const firstBuy = buyable(startWeek);
  if (firstBuy.length === 0) return { status: "empty", startWeek, skipped: [...skipped.values()] };

  let holdings = splitEqually(amount, firstBuy);
  let bitcoinValue = amount;
  const profits = new Map<string, number>(firstBuy.map((t) => [t, 0]));

  const series: SeriesPoint[] = [{ date: startWeek, value: amount, bitcoin: amount }];

  for (const week of heldWeeks) {
    if (input.rebalance && week !== startWeek) {
      const next = buyable(week);
      if (next.length > 0) holdings = splitEqually(sum(holdings.values()), next);
    }
    for (const [ticker, before] of holdings) {
      const after = before * (factorOf.get(`${ticker}|${week}`) ?? 1);
      holdings.set(ticker, after);
      profits.set(ticker, (profits.get(ticker) ?? 0) + after - before);
    }
    bitcoinValue *= factorOf.get(`BTC|${week}`)!;
    series.push({ date: addDays(week, 7), value: sum(holdings.values()), bitcoin: bitcoinValue });
  }

  const value = sum(holdings.values());
  const returnPct = (value / amount - 1) * 100;
  const bitcoinPct = (bitcoinValue / amount - 1) * 100;
  const lastWeek = heldWeeks.at(-1);

  return {
    status: "ok",
    startWeek,
    endWeek: lastWeek ? addDays(lastWeek, 7) : startWeek,
    weeksHeld: heldWeeks.length,
    value,
    profit: value - amount,
    returnPct,
    bitcoin: { value: bitcoinValue, returnPct: bitcoinPct },
    vsBitcoinPctPoint: returnPct - bitcoinPct,
    contributions: [...profits]
      .map(([ticker, profit]) => ({ ticker, name: names.get(ticker)!, profit, pctPoint: (profit / amount) * 100 }))
      .sort((a, b) => b.profit - a.profit),
    series,
    skipped: [...skipped.values()],
  };
}

export type Tally = { coin: PickCoin; surfaces: SurfaceId[]; meanOrder: number };

/** 한 질문의 한 주에 어떤 코인을 어느 AI가 불렀는지. 많이 부른 순, 같으면 앞에서 부른 순 */
export function tallyCoins(picks: Pick[], question: string, week: string): Tally[] {
  const found = new Map<string, { coin: PickCoin; orders: Map<SurfaceId, number> }>();
  for (const row of picks) {
    if (row.week !== week || row.question !== question) continue;
    row.coins.forEach((coin, i) => {
      const entry = found.get(coinKey(coin)) ?? { coin, orders: new Map<SurfaceId, number>() };
      if (!entry.orders.has(row.surface)) entry.orders.set(row.surface, i);
      found.set(coinKey(coin), entry);
    });
  }
  return [...found.values()]
    .map(({ coin, orders }) => ({
      coin,
      surfaces: [...orders.keys()],
      meanOrder: sum(orders.values()) / orders.size,
    }))
    .sort((a, b) => b.surfaces.length - a.surfaces.length || a.meanOrder - b.meanOrder);
}

/** 그 주에 고른 AI(또는 합의)가 부른 코인. 같은 티커를 다른 이름으로 불러도 하나로 센다. */
export function chosenCoins(
  input: InputPart<ScoreInput, "question" | "surface" | "consensusMin">,
  picks: Pick[],
  week: string,
): PickCoin[] {
  const { surface, consensusMin = CONSENSUS_MIN } = input;
  return tallyCoins(picks, input.question, week)
    .filter((t) => (surface === "consensus" ? t.surfaces.length >= consensusMin : t.surfaces.includes(surface)))
    .map((t) => t.coin);
}

type InputPart<T, K extends keyof T> = { [P in K]: T[P] };

export const coinKey = (c: PickCoin) => c.ticker ?? `?${c.genrankSlug ?? c.name}`;

const splitEqually = (total: number, tickers: string[]) =>
  new Map(tickers.map((t) => [t, total / tickers.length]));

const sum = (values: Iterable<number>) => [...values].reduce((a, b) => a + b, 0);
