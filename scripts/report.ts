/** data/*.json 확인용 요약. 실행: npx tsx scripts/report.ts */
import { readFileSync } from "node:fs";
import path from "node:path";
import { score } from "../lib/score";
import type { Pick, WeeklyReturn } from "../lib/types";

const load = <T>(name: string) =>
  JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../data", name), "utf8")) as T;
const picks = load<Pick[]>("picks.json");
const returns = load<WeeklyReturn[]>("returns.json");
const weeks = [...new Set(picks.map((p) => p.week))].sort();
const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;
const pct = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;

console.log("질문별·주차별 픽 개수: 코인 언급 수 합계 (코인을 부른 AI 수)");
console.table(
  Object.fromEntries(
    [...new Set(picks.map((p) => p.question))].map((q) => [
      q,
      Object.fromEntries(
        weeks.map((w) => {
          const rows = picks.filter((p) => p.question === q && p.week === w);
          return [w.slice(5), `${rows.reduce((n, p) => n + p.coins.length, 0)} (${rows.filter((p) => p.coins.length > 0).length})`];
        }),
      ),
    ]),
  ),
);

for (const rebalance of [false, true]) {
  for (const consensusMin of [6, 5, 4, 3, 2]) {
    const input = {
      question: "promising-altcoins-ko",
      surface: "consensus" as const,
      startWeek: weeks[0]!,
      amount: 1_000_000,
      rebalance,
      consensusMin,
    };
    const r = score(input, { picks, returns });
    const label = `유망 알트 · ${consensusMin}곳 이상 합의 · ${weeks[0]} 시작 · ${rebalance ? "매주 갈아타기" : "그대로 보유"}`;
    if (r.status === "empty") {
      console.log(`\n${label}: 살 수 있는 코인 없음`);
      continue;
    }
    console.log(`\n${label}`);
    console.log(
      `  ${won(r.value)} (${pct(r.returnPct)}), ${r.endWeek} 종가까지 ${r.weeksHeld}주 / 비트코인만 ${won(r.bitcoin.value)} (${pct(r.bitcoin.returnPct)}) / 차이 ${r.vsBitcoinPctPoint.toFixed(2)}%p`,
    );
    console.log(`  ${r.contributions.map((c) => `${c.ticker} ${won(c.profit)}`).join(", ")}`);
    if (r.skipped.length) console.log(`  빠진 코인: ${r.skipped.map((s) => s.name).join(", ")}`);
  }
}
