import { test } from "node:test";
import assert from "node:assert/strict";
import { coinDescription } from "../lib/copy";

test("코인 설명은 처음 불린 주부터 센 주 수를 쓰고, 조사 때문에 어색해지지 않는다", () => {
  const weeks = ["2026-12-06", "2026-12-13", "2026-12-20"];
  const text = coinDescription({ name: "이더리움", since: "2026-12-13", mentions: 7, weeks, returnPct: -3.2 });
  assert.equal(text, "이더리움, 12월 13일에 처음 나온 뒤 2주 동안 AI 답변에 7회 나왔습니다. 그때 샀다면 −3.20%. GenRank 측정, 업비트 종가 기준.");
  assert.equal(
    coinDescription({ name: "도지코인", since: "2026-12-20", mentions: 1, weeks, returnPct: null }),
    "도지코인, 12월 20일에 처음 나온 뒤 1주 동안 AI 답변에 1회 나왔습니다. GenRank 측정, 업비트 종가 기준.",
  );
});
