import { test } from "node:test";
import assert from "node:assert/strict";
import { dayLabel, signedPct, weekLabel, won, weekRange } from "../lib/format";

test("측정 주를 GenRank 표기(연도-주차)로 바꾸고 연말을 넘겨도 맞다", () => {
  assert.equal(weekLabel("2026-10-25"), "2026-44주");
  assert.equal(weekLabel("2026-12-20"), "2026-52주");
  assert.equal(weekLabel("2026-12-27"), "2026-53주");
  assert.equal(weekLabel("2027-01-03"), "2027-01주");
});

test("금액·수익률·날짜를 읽기 쉽게 쓴다", () => {
  assert.equal(won(651866.6), "651,867원");
  assert.equal(signedPct(3.456), "+3.46%");
  assert.equal(signedPct(-34.813), "−34.81%");
  assert.equal(signedPct(0.001), "0.00%");
  assert.equal(signedPct(-0.001), "0.00%");
  assert.equal(dayLabel("2026-10-25"), "10월 25일");
});

test("측정 기간은 같은 해면 뒤쪽 연도를 줄인다", () => {
  assert.equal(weekRange("2026-10-25", "2026-12-13"), "2026-44주~51주");
  assert.equal(weekRange("2026-12-13", "2027-01-03"), "2026-51주~2027-01주");
  assert.equal(weekRange("2026-12-13", "2026-12-13"), "2026-51주");
});

test("소수 자리를 줄일 때 자르지 않고 반올림한다", () => {
  assert.equal(signedPct(-12.79, "", 1), "−12.8");
  assert.equal(signedPct(0.04, "", 1), "0.0");
});
