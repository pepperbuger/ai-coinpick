import { test } from "node:test";
import assert from "node:assert/strict";
import { weeklyReturns } from "../scripts/lib/upbit";

// 업비트 주봉은 월요일 00:00 UTC 시작. 일요일 10-25 종가 = 10-19 시작 봉의 종가
const candle = (monday: string, trade_price: number) => ({ candle_date_time_utc: `${monday}T00:00:00`, trade_price });

test("측정 주 일요일 종가에서 다음 주 일요일 종가까지의 수익률을 구하고, 안 끝난 봉은 쓰지 않는다", () => {
  const candles = [candle("2026-11-02", 999), candle("2026-10-26", 150), candle("2026-10-19", 100)];
  const now = new Date("2026-11-04T00:00:00Z");
  assert.deepEqual(weeklyReturns("ETH", candles, "2026-10-25", now), [
    { ticker: "ETH", week: "2026-10-25", weeklyReturnPct: 50 },
  ]);
});

test("상장 전이라 시작 가격이 없는 주는 만들지 않는다", () => {
  const candles = [candle("2026-11-02", 300), candle("2026-10-26", 150)];
  const now = new Date("2026-11-09T00:00:00Z");
  assert.deepEqual(weeklyReturns("NEW", candles, "2026-10-25", now), [
    { ticker: "NEW", week: "2026-11-01", weeklyReturnPct: 100 },
  ]);
});
