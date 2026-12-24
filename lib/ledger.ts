import { addDays } from "./dates";
import { dayLabel, won } from "./format";
import type { SitePayload } from "./payload";
import { SURFACES } from "./surfaces";
import type { Pick, SurfaceId } from "./types";

/** 살 뻔했지만 안 사고 적어 둔 코인. week 일요일 종가에 샀다고 치고 채점한다 */
export type Note = { ticker: string; week: string; amount: number };
export const MAX_NOTES = 30;

export type LedgerData = {
  weeks: string[];
  returnWeeks: string[];
  returns: SitePayload["returns"];
  /** 티커마다 weeks 순서대로, 어느 AI가 불렀는지를 SURFACES 순서의 비트로 담는다 */
  calls: Record<string, number[]>;
};

/** 질문이 여러 개여도 같은 AI가 같은 주에 부른 것은 한 번이다 */
export function packCalls(picks: Pick[], weeks: string[]): LedgerData["calls"] {
  const calls: LedgerData["calls"] = {};
  for (const p of picks) {
    const w = weeks.indexOf(p.week);
    const bit = 1 << SURFACES.findIndex((s) => s.id === p.surface);
    for (const { ticker } of p.coins) {
      if (ticker) (calls[ticker] ??= weeks.map(() => 0))[w]! |= bit;
    }
  }
  return calls;
}

const mean = (xs: number[]) => (xs.length > 0 ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const pctAt = (data: LedgerData, ticker: string, week: string) => data.returns[ticker]?.[data.returnWeeks.indexOf(week)] ?? null;

export type CoinRecord = {
  weeks: { week: string; surfaces: SurfaceId[]; pct: number | null }[];
  /** AI가 한 곳이라도 부르고 한 주 뒤 종가까지 나온 주의 수 */
  scored: number;
  rose: number;
  meanPct: number | null;
  /** 같은 주들의 비트코인 평균 */
  bitcoinMeanPct: number | null;
};

export function coinRecord(ticker: string, data: LedgerData): CoinRecord {
  const weeks = data.weeks.map((week, i) => ({
    week,
    surfaces: SURFACES.filter((_, bit) => (data.calls[ticker]?.[i] ?? 0) & (1 << bit)).map((s) => s.id),
    pct: pctAt(data, ticker, week),
  }));
  const called = weeks.filter((w) => w.surfaces.length > 0 && w.pct !== null);
  return {
    weeks,
    scored: called.length,
    rose: called.filter((w) => w.pct! > 0).length,
    meanPct: mean(called.map((w) => w.pct!)),
    bitcoinMeanPct: mean(called.map((w) => pctAt(data, "BTC", w.week) ?? 0)),
  };
}

/** 종가는 나왔지만 한 주 뒤 종가는 아직 없는 일요일. 지금 적으면 이 종가로 적힌다 */
export const openWeek = (data: LedgerData) => addDays(data.returnWeeks.at(-1)!, 7);

/** 한 주 뒤 일요일 종가가 확정되고 사이트가 갱신되는 월요일 */
export const scoredOn = (week: string) => addDays(week, 8);

export type Settled =
  | { status: "waiting"; scoredOn: string }
  | { status: "no-price" }
  | { status: "scored"; profit: number; returnPct: number; bitcoinPct: number; through: string };

export function settle({ ticker, week, amount }: Note, data: LedgerData): Settled {
  const from = data.returnWeeks.indexOf(week);
  if (from < 0) return { status: "waiting", scoredOn: scoredOn(week) };
  if (pctAt(data, ticker, week) === null) return { status: "no-price" };
  const grow = (t: string) => data.returns[t]!.slice(from).reduce<number>((v, pct) => v * (1 + (pct ?? 0) / 100), 1);
  const factor = grow(ticker);
  return {
    status: "scored",
    profit: amount * (factor - 1),
    returnPct: (factor - 1) * 100,
    bitcoinPct: (grow("BTC") - 1) * 100,
    through: openWeek(data),
  };
}

/** 안 사서 지킨 돈. 올라서 놓친 돈은 음수로 더한다. 채점한 줄이 없으면 null */
export function savedMoney(notes: Note[], data: LedgerData): number | null {
  const scored = notes.flatMap((n) => {
    const r = settle(n, data);
    return r.status === "scored" ? [-r.profit] : [];
  });
  return scored.length > 0 ? scored.reduce((a, b) => a + b, 0) : null;
}

export const moneyLabel = (saved: number) => (saved >= 0 ? "지킨 돈" : "놓친 돈");

/** 남에게 보내는 한 줄 */
export function ledgerLine(notes: Note[], data: LedgerData, names: Record<string, string>): string {
  const total = savedMoney(notes, data);
  const shown = total === null ? notes : notes.filter((n) => settle(n, data).status === "scored");
  const coins = [...new Set(shown.map((n) => names[n.ticker] ?? n.ticker))];
  const list = coins.slice(0, 3).join(", ") + (coins.length > 3 ? ` 외 ${coins.length - 3}개` : "");
  const open = openWeek(data);
  return total === null
    ? `${list}, 살 뻔했는데 안 사고 적어 뒀습니다. ${dayLabel(scoredOn(open))}에 채점합니다.`
    : `${list}, 안 사서 ${moneyLabel(total)} ${won(Math.abs(total))}. ${dayLabel(open)} 업비트 종가 기준.`;
}

const same = (a: Note, b: Note) => a.ticker === b.ticker && a.week === b.week;

export function withNote(notes: Note[], note: Note): Note[] {
  return notes.some((n) => same(n, note)) ? notes.map((n) => (same(n, note) ? note : n)) : [note, ...notes].slice(0, MAX_NOTES);
}

/** 브라우저에 저장된 값은 깨지거나 고쳐졌을 수 있으므로 아는 값만 받는다 */
export function parseNotes(raw: string | null, known: { weeks: string[]; tickers: Set<string> }): Note[] {
  let rows: unknown;
  try {
    rows = JSON.parse(raw ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((n) => n && known.tickers.has(n.ticker) && known.weeks.includes(n.week) && Number.isFinite(n.amount) && n.amount > 0)
    .map(({ ticker, week, amount }) => ({ ticker, week, amount }))
    .slice(0, MAX_NOTES);
}

/** 채점일 낮 12시(한국 시간) 알림. 달력은 남과 함께 쓰기도 하므로 코인 이름과 금액은 넣지 않는다 */
export function calendarFile(day: string, url: string): string {
  const d = day.replaceAll("-", "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ai-coinpick//ledger//KO",
    "BEGIN:VEVENT", `UID:ledger-${d}@ai-coinpick`, `DTSTAMP:${d}T000000Z`,
    `DTSTART:${d}T030000Z`, `DTEND:${d}T031000Z`,
    "SUMMARY:안 산 코인 장부 채점", `DESCRIPTION:${url}`, `URL:${url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:안 산 코인 장부 채점", "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}
