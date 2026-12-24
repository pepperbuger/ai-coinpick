import { addDays } from "./dates";
import { dayLabel, shortDate, signedPct, won } from "./format";
import { coinRecord, moneyLabel, type CoinRecord, type LedgerData } from "./ledger";

/** 한 번에 참아 보는 주 수. 휴대폰 한 화면과 손가락이 견디는 길이 */
export const HOLD_WEEKS = 8;

export type Round = CoinRecord["weeks"][number] & { pct: number };

/** 마지막으로 채점된 주에서 거슬러 올라가며, 종가가 끊기지 않은 주만 */
export function holdRounds(ticker: string, data: LedgerData, max = HOLD_WEEKS): Round[] {
  const rounds: Round[] = [];
  const scored = coinRecord(ticker, data).weeks.filter((w) => data.returnWeeks.includes(w.week));
  for (const w of scored.reverse()) {
    if (w.pct === null || rounds.length === max) break;
    rounds.unshift({ ...w, pct: w.pct });
  }
  return rounds;
}

const grow = (rounds: Round[]) => rounds.reduce((v, r) => v * (1 + r.pct / 100), 1);

/** 첫 주에 사지 않고 n주를 참은 지금까지 지킨 돈. 올랐으면 음수(놓친 돈) */
export const keptAfter = (rounds: Round[], n: number, amount: number) => amount * (1 - grow(rounds.slice(0, n)));

export type Receipt = {
  ticker: string;
  title: string;
  quantity: string;
  rows: { week: string; date: string; calls: number; pct: number; mark: "참음" | "샀음" | "" }[];
  totals: [label: string, value: string][];
  result: { label: string; value: string };
};

/** boughtAt: 손을 뗀 주의 순서. 끝까지 참았으면 null */
export function receiptOf(ticker: string, rounds: Round[], boughtAt: number | null, amount: number): Receipt {
  const rows = rounds.map((r, i) => ({
    week: r.week,
    date: shortDate(r.week),
    calls: r.surfaces.length,
    pct: r.pct,
    mark: boughtAt === null || i < boughtAt ? ("참음" as const) : i === boughtAt ? ("샀음" as const) : ("" as const),
  }));
  const through = addDays(rounds.at(-1)!.week, 7);
  if (boughtAt === null) {
    const saved = keptAfter(rounds, rounds.length, amount);
    return {
      ticker, rows, title: "안 산 영수증", quantity: "0개",
      totals: [["결제 금액", "0원"], [`${dayLabel(rounds[0]!.week)}에 샀다면`, won(amount - saved)]],
      result: { label: moneyLabel(saved), value: won(Math.abs(saved)) },
    };
  }
  const value = amount * grow(rounds.slice(boughtAt));
  return {
    ticker, rows, title: "참다 만 영수증", quantity: "샀음",
    totals: [[`${dayLabel(rounds[boughtAt]!.week)} 결제 금액`, won(amount)], [`${dayLabel(through)} 종가로`, won(value)]],
    result: { label: value >= amount ? "번 돈" : "잃은 돈", value: won(Math.abs(value - amount)) },
  };
}

export const rowText = (r: Receipt["rows"][number]) => ({ calls: `AI ${r.calls}곳이 부름`, pct: signedPct(r.pct, "%", 1) });
