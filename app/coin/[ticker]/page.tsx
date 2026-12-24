import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { coinDescription } from "../../../lib/copy";
import { coins, returns, weeks } from "../../../lib/data";
import { dayLabel, signedPct, trend, weekLabel } from "../../../lib/format";
import { SCORED_QUESTIONS, questionOf } from "../../../lib/questions";
import { scoreCoins } from "../../../lib/score";
import { genrankBrand, genrankQuestion } from "../../../lib/site";
import { SURFACES, surfaceName } from "../../../lib/surfaces";

type Props = { params: Promise<{ ticker: string }> };

const scoredWeeks = new Set(returns.map((r) => r.week));

export const dynamicParams = false;
export const generateStaticParams = () => coins.map(({ ticker }) => ({ ticker }));

function load(ticker: string) {
  const coin = coins.find((c) => c.ticker === ticker);
  if (!coin) return null;
  const since = coin.mentions[0]!.week;
  const result = scoreCoins([{ name: coin.name, ticker, genrankSlug: coin.genrankSlug }], { startWeek: since, amount: 1_000_000 }, returns);
  return { coin, since, result: result.status === "ok" && result.weeksHeld > 0 ? result : null };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = load((await params).ticker);
  if (!found) return {};
  const { coin, since, result } = found;
  return {
    title: `${coin.name}(${coin.ticker}), AI가 부른 기록과 수익률`,
    description: coinDescription({ name: coin.name, since, mentions: coin.mentions.length, weeks, returnPct: result?.returnPct ?? null }),
    alternates: { canonical: `/coin/${coin.ticker}` },
  };
}

export default async function CoinPage({ params }: Props) {
  const found = load((await params).ticker);
  if (!found) notFound();
  const { coin, since, result } = found;
  const pctOf = new Map(returns.filter((r) => r.ticker === coin.ticker).map((r) => [r.week, r.weeklyReturnPct]));
  const surfaces = SURFACES.filter((s) => coin.mentions.some((m) => m.surface === s.id));
  const questions = SCORED_QUESTIONS.filter((q) => coin.mentions.some((m) => m.question === q.slug));

  return (
    <>
      <div className="lede">
        <h1>{coin.name} <span className="num" style={{ fontSize: "0.6em" }}>{coin.ticker}</span></h1>
        <p>
          {dayLabel(since)}에 처음 나온 뒤 AI {surfaces.length}곳의 답변에 모두 {coin.mentions.length}회 나왔습니다.{" "}
          {coin.genrankSlug && <a href={genrankBrand(coin.genrankSlug)}>GenRank.com에서 이 코인 보기</a>}
        </p>
      </div>
      <section>
        <h2>처음 불린 주에 샀다면</h2>
        {result ? (
          <>
            <p className="result-value" style={{ marginTop: 12 }}><span className={trend(result.returnPct)}>{signedPct(result.returnPct)}</span></p>
            <p className="result-note">
              같은 기간 비트코인은 <span className={`num ${trend(result.bitcoin.returnPct)}`}>{signedPct(result.bitcoin.returnPct)}</span>
            </p>
            <p className="source"><a href={coin.genrankSlug ? genrankBrand(coin.genrankSlug) : genrankQuestion(questions[0]!.slug)}>GenRank.com {coin.name}</a> {weekLabel(since)} 측정 · 업비트 {dayLabel(result.endWeek)} 종가 · {result.weeksHeld}주 보유</p>
          </>
        ) : (
          <p className="result-note">그 주의 업비트 시세가 없거나 아직 한 주가 지나지 않아 채점할 수 없습니다.</p>
        )}
        <div className="actions">
          <a className="btn main" href={`/?coin=${coin.ticker}#check`}>안 사고 적어 두기</a>
          <a className="btn" href={`/?me=${coin.ticker}#calc`}>AI 픽과 겨뤄 보기</a>
        </div>
      </section>
      <section>
        <h2>누가 언제 불렀나</h2>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table>
            <thead><tr><th>측정 주</th><th>부른 AI와 질문</th><th className="r">한 주 뒤</th></tr></thead>
            <tbody>
              {[...weeks].reverse().map((week) => {
                const rows = coin.mentions.filter((m) => m.week === week);
                const pct = pctOf.get(week);
                return (
                  <tr key={week}>
                    <td className="num" style={{ whiteSpace: "nowrap" }}>{weekLabel(week).slice(5)}<span className="coin-sub">{dayLabel(week)}</span></td>
                    <td>
                      {rows.length === 0 && <span className="mute">부른 AI 없음</span>}
                      {questions.map((q) => {
                        const who = rows.filter((m) => m.question === q.slug);
                        return who.length > 0 && (
                          <div key={q.slug}>
                            {q.label}<span className="coin-sub">{who.map((m) => surfaceName(m.surface)).join(", ")}</span>
                          </div>
                        );
                      })}
                    </td>
                    <td className={`r num ${pct === undefined ? "mute" : trend(pct)}`}>
                      {pct !== undefined ? signedPct(pct) : scoredWeeks.has(week) ? "시세 없음" : "채점 전"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="links">
          {questions.map((q) => <a key={q.slug} href={genrankQuestion(q.slug)}>GenRank.com {questionOf(q.slug)!.label} 답변</a>)}
        </div>
      </section>
    </>
  );
}
