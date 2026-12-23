import { test } from "node:test";
import assert from "node:assert/strict";
import { createMatcher } from "../scripts/lib/coins";

const markets = [
  { market: "KRW-UNI", korean_name: "유니스왑", english_name: "Uniswap" },
  { market: "KRW-XRP", korean_name: "엑스알피(리플)", english_name: "XRP" },
  { market: "KRW-TAO", korean_name: "비트텐서", english_name: "Bittensor" },
  { market: "KRW-AI", korean_name: "젠신", english_name: "Gensyn" },
  { market: "BTC-DAI", korean_name: "다이", english_name: "Dai" },
];
const match = createMatcher(markets, { 비텐서: "TAO", 업비트: "not-a-coin", 옛코인: "GONE" });

test("한글명·영문명이 대소문자와 공백에 상관없이 매칭된다", () => {
  assert.deepEqual(match("유니스왑"), { ticker: "UNI", how: "name" });
  assert.deepEqual(match("BITTENSOR "), { ticker: "TAO", how: "name" });
});

test("괄호가 붙은 이름은 괄호 앞 이름, 괄호 안 티커 순으로 찾는다", () => {
  assert.deepEqual(match("유니스왑(UNI)"), { ticker: "UNI", how: "name" });
  assert.deepEqual(match("리플"), { ticker: "XRP", how: "name" });
  assert.deepEqual(match("텐서네트웍스 (TAO)"), { ticker: "TAO", how: "ticker" });
});

test("두 글자 이하 티커는 우연히 겹치기 쉬워 티커로 매칭하지 않는다", () => {
  assert.deepEqual(match("어떤코인(AI)"), { ticker: null, how: "none" });
});

test("수동 표가 먼저이고, 코인이 아닌 브랜드와 원화마켓에 없는 코인을 구분한다", () => {
  assert.deepEqual(match("비텐서"), { ticker: "TAO", how: "manual" });
  assert.deepEqual(match("업비트"), { ticker: null, how: "not-a-coin" });
  assert.deepEqual(match("다이"), { ticker: null, how: "none" });
  assert.deepEqual(match("옛코인"), { ticker: null, how: "not-on-upbit", symbol: "GONE" });
});

test("이름은 다르지만 티커가 같은 별개 코인을 업비트 코인으로 잘못 잇지 않는다", () => {
  const real = createMatcher([
    { market: "KRW-HYPER", korean_name: "하이퍼레인", english_name: "Hyperlane" },
    { market: "KRW-PRL", korean_name: "펄", english_name: "Perle" },
  ]);
  assert.equal(real("비트코인 하이퍼 (HYPER)").ticker, null);
  assert.equal(real("펄(PEARL)").ticker, null);
  assert.equal(real("하이퍼레인").ticker, "HYPER");
});
