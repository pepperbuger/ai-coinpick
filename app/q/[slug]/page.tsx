import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Simulator } from "../../../components/Simulator";
import { MIN_WEEKS_NOTE } from "../../../lib/copy";
import { coinName, defaultState, firstWeek, payload, picks, questionPicks, returns, weeks } from "../../../lib/data";
import { surfaceRanking } from "../../../lib/findings";
import { dayLabel, signedPct, trend, weekLabel, won } from "../../../lib/format";
import { SCORED_QUESTIONS } from "../../../lib/questions";
import { CONSENSUS_MIN, score, tallyCoins } from "../../../lib/score";
import { genrankBrand, genrankQuestion } from "../../../lib/site";
import { surfaceName } from "../../../lib/surfaces";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => SCORED_QUESTIONS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const q = SCORED_QUESTIONS.find((x) => x.slug === slug);
  if (!q) return {};
  const r = score(defaultState(slug), { picks, returns });
  const result = r.status === "ok" ? ` ${dayLabel(firstWeek)}에 100만 원어치 샀다면 ${won(r.value)}(${signedPct(r.returnPct)}).` : "";
  return {
    title: `"${q.text}" AI 답변 성적`,
    description: `"${q.text}"라고 물었을 때 AI 3곳 이상이 같이 부른 코인을 업비트 종가로 채점했습니다.${result}`,
    alternates: { canonical: `/q/${slug}` },
  };
}

export default async function QuestionPage({ params }: Props) {
  const { slug } = await params;
  const q = SCORED_QUESTIONS.find((x) => x.slug === slug);
  if (!q) notFound();
  const pctOf = new Map(returns.map((r) => [`${r.ticker}|${r.week}`, r.weeklyReturnPct]));
  const ranking = surfaceRanking(picks, returns, [slug]);

  return (
    <>
      <div className="lede">
        <h1>“{q.text}”</h1>
        <p>
          AI 6곳에 매주 이렇게 묻고 나온 답을 채점합니다. 원래 답변은{" "}
          <a href={genrankQuestion(slug)}>GenRank.com의 이 질문 페이지</a>에 있습니다.
        </p>
      </div>
      <Simulator payload={payload} initial={{ question: slug, picks: questionPicks(slug) }} defaults={defaultState(slug)} />

      <section>
        <h2>주마다 같이 부른 코인</h2>
        <p className="mute">AI {CONSENSUS_MIN}곳 이상이 부른 코인과, 같은 금액씩 사서 한 주 뒤 수익률. 코인 이름을 누르면 GenRank.com 기록이 열립니다.</p>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table>
            <thead><tr><th>측정 주</th><th>코인(부른 AI 수)</th><th className="r">한 주 뒤</th></tr></thead>
            <tbody>
              {[...weeks].reverse().map((week) => {
                const tally = tallyCoins(picks, slug, week).filter((t) => t.surfaces.length >= CONSENSUS_MIN);
                const pcts = tally.flatMap((t) => pctOf.get(`${t.coin.ticker}|${week}`) ?? []);
                const mean = pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null;
                return (
                  <tr key={week}>
                    <td className="num" style={{ whiteSpace: "nowrap" }}>
                      {weekLabel(week).slice(5)}<span className="coin-sub">{dayLabel(week)}</span>
                    </td>
                    <td>
                      {tally.length === 0 && <span className="mute">같이 부른 코인 없음</span>}
                      {tally.map((t, i) => (
                        <span key={t.coin.ticker ?? t.coin.name}>
                          {i > 0 && ", "}
                          {t.coin.genrankSlug ? <a href={genrankBrand(t.coin.genrankSlug)}>{t.coin.ticker ? coinName(t.coin.ticker) : t.coin.name}</a> : t.coin.name}
                          ({t.surfaces.length})
                        </span>
                      ))}
                    </td>
                    <td className={`r num ${mean === null ? "mute" : trend(mean)}`}>
                      {mean !== null ? signedPct(mean) : pctOf.has(`BTC|${week}`) ? "살 코인 없음" : "채점 전"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>이 질문에서 AI별 성적</h2>
        <p className="mute">매주 부른 코인을 같은 금액씩 사서 한 주 들고 있었을 때의 평균. {MIN_WEEKS_NOTE(weeks.length)}</p>
        <table style={{ marginTop: 14 }}>
          <thead><tr><th>AI 서비스</th><th className="r">채점한 주</th><th className="r">주 평균</th></tr></thead>
          <tbody>
            {ranking.map((r) => (
              <tr key={r.surface}>
                <td>{surfaceName(r.surface)}</td>
                <td className="r num">{r.samples}주</td>
                <td className={`r num ${trend(r.meanPct)}`}>{signedPct(r.meanPct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="source"><a href={genrankQuestion(slug)}>GenRank.com {q.label} 답변</a> {weekLabel(firstWeek)}~{weekLabel(weeks.at(-1)!)} 측정 · 시세: 업비트 종가</p>
      </section>
    </>
  );
}
