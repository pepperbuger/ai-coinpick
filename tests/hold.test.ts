import { test } from "node:test";
import assert from "node:assert/strict";
import { holdRounds, keptAfter, receiptOf } from "../lib/hold";
import type { LedgerData } from "../lib/ledger";

const weeks = ["2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20"];
const data: LedgerData = {
  weeks,
  returnWeeks: weeks.slice(0, 3),
  returns: { BTC: [0, 0, 0], ETH: [-10, -10, 100], NEW: [null, 20, 0], GAP: [5, null, 5] },
  calls: { ETH: [0b11, 0, 0b1, 0b111] },
};
const text = (r: ReturnType<typeof receiptOf>) => ({ title: r.title, rows: r.rows.map((x) => x.mark), totals: r.totals, result: r.result });

test("참는 구간은 종가가 끊기지 않은 최근 주까지이고, 정한 주 수를 넘지 않는다", () => {
  assert.deepEqual(holdRounds("ETH", data, 8).map((r) => [r.week, r.surfaces.length, r.pct]), [[weeks[0], 2, -10], [weeks[1], 0, -10], [weeks[2], 1, 100]]);
  assert.deepEqual(holdRounds("ETH", data, 2).map((r) => r.week), weeks.slice(1, 3));
  assert.deepEqual(holdRounds("NEW", data, 8).map((r) => r.week), weeks.slice(1, 3)); // 상장 전 주는 뺀다
  assert.deepEqual(holdRounds("GAP", data, 8).map((r) => r.week), [weeks[2]]);
  assert.deepEqual(holdRounds("없음", data, 8), []);
});

test("참는 동안 지킨 돈은 첫 주에 샀을 때의 손실이고, 오르면 음수다", () => {
  const rounds = holdRounds("ETH", data, 8);
  assert.deepEqual([0, 1, 2, 3].map((n) => Math.round(keptAfter(rounds, n, 1_000_000))), [0, 100_000, 190_000, -620_000]);
});

test("끝까지 참으면 결제 금액 0원인 안 산 영수증이 나온다", () => {
  const r = receiptOf("ETH", holdRounds("ETH", data, 8), null, 1_000_000);
  assert.deepEqual(text(r), {
    title: "안 산 영수증",
    rows: ["참음", "참음", "참음"],
    totals: [["결제 금액", "0원"], ["11월 29일에 샀다면", "1,620,000원"]],
    result: { label: "놓친 돈", value: "620,000원" },
  });
  assert.equal(r.quantity, "0개");
});

test("중간에 손을 떼면 그 주 종가에 산 것으로 치고, 그 뒤 주까지 지금 값을 낸다", () => {
  const r = receiptOf("ETH", holdRounds("ETH", data, 8), 1, 1_000_000);
  assert.deepEqual(text(r), {
    title: "참다 만 영수증",
    rows: ["참음", "샀음", ""],
    totals: [["12월 6일 결제 금액", "1,000,000원"], ["12월 20일 종가로", "1,800,000원"]],
    result: { label: "번 돈", value: "800,000원" },
  });
  const first = receiptOf("ETH", holdRounds("ETH", data, 1).map((x) => ({ ...x, pct: -25 })), 0, 1_000_000);
  assert.deepEqual(first.result, { label: "잃은 돈", value: "250,000원" });
  assert.equal(first.quantity, "샀음");
});
