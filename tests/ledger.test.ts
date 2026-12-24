import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarFile, coinRecord, ledgerLine, openWeek, packCalls, parseNotes, savedMoney, scoredOn, settle, withNote, type Note } from "../lib/ledger";
import type { Pick, SurfaceId } from "../lib/types";

const [W1, W2, W3] = ["2026-12-06", "2026-12-13", "2026-12-20"];
const pick = (week: string, question: string, surface: SurfaceId, ...ts: string[]): Pick => ({
  week, question, surface, coins: ts.map((t) => ({ name: t, genrankSlug: t, ticker: t === "없음" ? null : t })),
});
const picks = [
  pick(W1, "q", "claude", "SOL"), pick(W1, "q2", "claude", "SOL"), // 같은 AI가 두 질문에서 불러도 한 곳
  pick(W3, "q", "claude", "SOL", "없음"), pick(W3, "q", "gemini", "SOL"),
];
const weeks = [W1, W2, W3];
const data = {
  weeks,
  returnWeeks: [W1, W2],
  returns: { BTC: [10, 0], SOL: [-10, -10], NEW: [null, 50] },
  calls: packCalls(picks, weeks),
};
const note = (ticker: string, week: string, amount = 1_000_000): Note => ({ ticker, week, amount });

test("코인 기록: 주마다 부른 AI를 질문에 상관없이 한 번씩 세고, 부른 주만 한 주 뒤 성적을 낸다", () => {
  const r = coinRecord("SOL", data);
  assert.deepEqual(r.weeks, [
    { week: W1, surfaces: ["claude"], pct: -10 },
    { week: W2, surfaces: [], pct: -10 },
    { week: W3, surfaces: ["claude", "gemini"], pct: null },
  ]);
  assert.deepEqual([r.scored, r.rose, r.meanPct, r.bitcoinMeanPct], [1, 0, -10, 10]);
});

test("AI가 한 번도 안 부른 코인은 평균을 지어내지 않는다", () => {
  const r = coinRecord("NEW", data);
  assert.deepEqual([r.scored, r.rose, r.meanPct, r.bitcoinMeanPct], [0, 0, null, null]);
});

test("아직 채점 전인 주에 적으면 다음 월요일에 채점하고, 지난 주는 지금까지를 바로 채점한다", () => {
  assert.equal(openWeek(data), W3);
  assert.equal(scoredOn(W3), "2026-12-28");
  assert.deepEqual(settle(note("SOL", W3), data), { status: "waiting", scoredOn: "2026-12-28" });

  const r = settle(note("SOL", W1), data);
  assert.ok(r.status === "scored");
  assert.equal(Math.round(r.profit), -190_000);
  assert.ok(Math.abs(r.returnPct + 19) < 1e-9);
  assert.ok(Math.abs(r.bitcoinPct - 10) < 1e-9);
  assert.equal(r.through, W3);
});

test("그 주에 상장 전이던 코인은 채점하지 않는다", () => {
  assert.deepEqual(settle(note("NEW", W1), data), { status: "no-price" });
  assert.equal(settle(note("NEW", W2), data).status, "scored");
});

test("안 사서 지킨 돈은 손실의 반대이고, 채점 전과 시세 없는 줄은 빼고 더한다", () => {
  const notes = [note("SOL", W1), note("NEW", W2, 100_000), note("SOL", W3), note("NEW", W1)];
  assert.equal(Math.round(savedMoney(notes, data)!), 140_000);
  assert.equal(savedMoney([note("SOL", W3)], data), null);
});

test("같은 코인을 같은 주에 다시 적으면 금액만 바꾸고, 새 줄은 맨 위에 둔다", () => {
  const one = withNote([], note("SOL", W3));
  assert.deepEqual(withNote(one, note("SOL", W3, 50_000)), [note("SOL", W3, 50_000)]);
  assert.deepEqual(withNote(one, note("BTC", W3)).map((n) => n.ticker), ["BTC", "SOL"]);
});

test("브라우저에 저장된 장부가 깨졌거나 모르는 값이면 그 줄만 버린다", () => {
  const known = { weeks, tickers: new Set(["SOL"]) };
  const good = note("SOL", W1);
  assert.deepEqual(parseNotes(JSON.stringify([good, { ...good, ticker: "X" }, { ...good, week: "어제" }, { ...good, amount: -1 }, null]), known), [good]);
  assert.deepEqual(parseNotes("{깨짐", known), []);
  assert.deepEqual(parseNotes(null, known), []);
  assert.deepEqual(parseNotes("{}", known), []);
});

test("달력 파일은 채점일 낮 12시(한국 시간) 일정이고, 산 코인이나 금액은 담지 않는다", () => {
  const ics = calendarFile("2026-12-28", "https://example.com/#ledger");
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART:20261228T030000Z\r\n/);
  assert.match(ics, /URL:https:\/\/example\.com\/#ledger\r\n/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  assert.doesNotMatch(ics, /SOL|만 원/);
});

test("보내는 글에는 채점이 끝난 코인만 지킨 돈·놓친 돈과 묶고, 없으면 채점일을 알린다", () => {
  const names = { SOL: "솔라나", NEW: "새코인", BTC: "비트코인" };
  assert.equal(
    ledgerLine([note("SOL", W3), note("NEW", W2, 100_000)], data, names),
    "새코인, 안 사서 놓친 돈 50,000원. 12월 20일 업비트 종가 기준.",
  );
  assert.equal(ledgerLine([note("SOL", W3)], data, names), "솔라나, 살 뻔했는데 안 사고 적어 뒀습니다. 12월 28일에 채점합니다.");
  assert.match(ledgerLine([note("SOL", W1), note("SOL", W2)], data, names), /^솔라나, 안 사서 지킨 돈/); // 같은 코인은 한 번만
});
