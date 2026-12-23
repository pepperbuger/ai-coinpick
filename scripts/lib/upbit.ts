import path from "node:path";
import type { WeeklyReturn } from "../../lib/types";
import type { UpbitMarket } from "./coins";
import { addDays, readJson, sleep, writeText } from "./util";

const BASE = "https://api.upbit.com/v1";
const WEEK_MS = 7 * 86_400_000;

export type Candle = { candle_date_time_utc: string; trade_price: number };

/**
 * GenRank 주는 일요일(KST), 업비트 주봉은 월요일 00:00 UTC(= 09:00 KST)에 시작한다.
 * 그래서 일요일 W의 종가 = 월요일 W-6에 시작해 W+1에 끝난 봉의 종가.
 */
export function weeklyReturns(ticker: string, candles: Candle[], firstWeek: string, now: Date): WeeklyReturn[] {
  const closeOnSunday = new Map<string, number>();
  for (const c of candles) {
    const monday = c.candle_date_time_utc.slice(0, 10);
    if (Date.parse(monday) + WEEK_MS <= now.getTime()) closeOnSunday.set(addDays(monday, 6), c.trade_price);
  }
  return [...closeOnSunday.keys()]
    .filter((week) => week >= firstWeek && closeOnSunday.has(addDays(week, 7)))
    .sort()
    .map((week) => {
      const pct = (closeOnSunday.get(addDays(week, 7))! / closeOnSunday.get(week)! - 1) * 100;
      return { ticker, week, weeklyReturnPct: Number(pct.toFixed(4)) };
    });
}

/** 마지막으로 끝난 주봉의 다음 월요일. 새 주봉이 닫히면 캐시 폴더가 바뀐다. */
function currentMonday(now: Date): string {
  const daysSinceMonday = (now.getUTCDay() + 6) % 7;
  return addDays(now.toISOString().slice(0, 10), -daysSinceMonday);
}

export function createUpbit(cacheDir: string, now: Date) {
  const dir = path.join(cacheDir, "upbit", currentMonday(now));

  async function get<T>(url: string, cacheName: string): Promise<T> {
    const file = path.join(dir, `${cacheName}.json`);
    const cached = await readJson<T>(file);
    if (cached) return cached;
    for (let attempt = 1; ; attempt++) {
      await sleep(150); // 초당 10회 한도 아래로
      const res = await fetch(BASE + url, { signal: AbortSignal.timeout(15_000) });
      if (res.ok) {
        const body = (await res.json()) as T;
        await writeText(file, JSON.stringify(body));
        return body;
      }
      if ((res.status !== 429 && res.status < 500) || attempt === 4) {
        throw new Error(`업비트 ${url} 응답 ${res.status}`);
      }
      await sleep(1000 * attempt);
    }
  }

  return {
    markets: () => get<UpbitMarket[]>("/market/all", "markets"),
    weeklyCandles: (ticker: string, count: number) =>
      get<Candle[]>(`/candles/weeks?market=KRW-${encodeURIComponent(ticker)}&count=${count}`, `KRW-${ticker}-${count}`),
  };
}
