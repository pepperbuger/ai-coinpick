import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeState, encodeState, type SimState } from "../lib/share";

const base: SimState = {
  question: "promising-altcoins-ko", surface: "consensus", consensusMin: 3,
  startWeek: "2026-10-25", amount: 1_000_000, rebalance: false, mine: [],
};
const valid = { weeks: ["2026-10-25", "2026-11-01"], tickers: new Set(["DOGE", "XRP", "SOL", "ETH"]) };

test("선택 상태를 링크에 담았다가 그대로 되살린다", () => {
  const state: SimState = { ...base, question: "popular-meme-coins-ko", surface: "naver-ai-tab", startWeek: "2026-11-01", amount: 5_000_000, rebalance: true, mine: ["DOGE", "XRP"] };
  assert.deepEqual(decodeState(encodeState(state), base, valid), state);
  const six: SimState = { ...base, consensusMin: 6 };
  assert.deepEqual(decodeState(encodeState(six), base, valid), six);
});

test("링크의 잘못된 값은 무시하고 기본값을 쓴다", () => {
  assert.deepEqual(decodeState("q=trusted-stablecoins-ko&ai=evil&week=2020-01-05&won=-5&mode=x&me=NOPE", base, valid), base);
  assert.deepEqual(decodeState("won=abc", base, valid), base);
  assert.equal(decodeState("won=99999999999999", base, valid).amount, 10_000_000_000);
  assert.deepEqual(decodeState("me=DOGE,DOGE,XRP,SOL,ETH", base, valid).mine, ["DOGE", "XRP", "SOL"]);
});
