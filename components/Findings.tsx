import { coinName, picks, returns, weeks } from "../lib/data";
import { agreementGap, longestTop, surfaceRanking } from "../lib/findings";
import { dayLabel, signedPct, trend, weekLabel } from "../lib/format";
import { SCORED_QUESTIONS, questionOf } from "../lib/questions";
import { genrankBrand, genrankQuestion } from "../lib/site";
import { surfaceName } from "../lib/surfaces";

const slugs = SCORED_QUESTIONS.map((q) => q.slug);
const Pct = ({ n }: { n: number }) => <span className={`num ${trend(n)}`}>{signedPct(n)}</span>;

function Sources({ questions, from, to }: { questions: string[]; from: string; to: string }) {
  return (
    <>
      <p className="source">근거: GenRank.com {weekLabel(from)}~{weekLabel(to)} 측정</p>
      <div className="links">
        {questions.map((q) => <a key={q} href={genrankQuestion(q)}>{questionOf(q)!.label} 원본</a>)}
      </div>
    </>
  );
}

/** 빌드할 때마다 data/*.json에서 다시 계산하는 발견 3개 */
export function Findings() {
  const gap = agreementGap(picks, returns, slugs);
  const top = longestTop(picks, returns, slugs);
  const ranking = surfaceRanking(picks, returns, slugs);
  const [first, last] = [ranking[0], ranking.at(-1)];
  const scoredWeeks = weeks.filter((w) => returns.some((r) => r.week === w));
  if (scoredWeeks.length === 0) return null;

  return (
    <section>
      <h2>AI 답변과 시세를 겹쳐 보니</h2>
      <p className="mute">질문 {slugs.length}개의 답변 전체를 매주 다시 계산합니다.</p>
      <div className="news">
        {gap && (
          <article>
            <h3>
              {gap.all.meanPct > gap.single.meanPct ? "6곳이 다 부른 코인이 한 곳만 부른 코인보다 나았다" : "6곳이 다 부른 코인이 한 곳만 부른 코인보다 못했다"}
            </h3>
            <p>
              6곳이 모두 부른 코인은 다음 한 주 평균 <Pct n={gap.all.meanPct} />({gap.all.count}건), 딱 한 곳만 부른 코인은{" "}
              <Pct n={gap.single.meanPct} />({gap.single.count}건)였습니다.
            </p>
            <Sources questions={gap.questions} from={gap.weeks[0]!} to={gap.weeks.at(-1)!} />
          </article>
        )}
        {top && (
          <article>
            <h3>{top.weeks}주 내내 가장 많은 AI가 부른 {coinName(top.ticker)}, 수익률은 {signedPct(top.returnPct)}</h3>
            <p>
              {questionOf(top.question)!.label} 질문에서 매주 가장 많은 AI가 부른 코인은{" "}
              {top.genrankSlug ? <a href={genrankBrand(top.genrankSlug)}>{coinName(top.ticker)}</a> : coinName(top.ticker)}입니다. {dayLabel(top.fromWeek)}부터{" "}
              {dayLabel(top.pricedTo)}까지 <Pct n={top.returnPct} />, 같은 기간 비트코인은 <Pct n={top.bitcoinPct} />였습니다.
              {top.tiedWith.length > 0 &&
                ` ${top.tiedWith.map((t) => `${coinName(t.ticker)}(${questionOf(t.question)!.label})`).join(", ")}도 ${top.weeks}주 내내 같은 자리였습니다.`}
            </p>
            <Sources questions={[top.question, ...top.tiedWith.map((t) => t.question)]} from={top.fromWeek} to={top.toWeek} />
          </article>
        )}
        {first && last && first !== last && (
          <article>
            <h3>픽 성적 1등은 {surfaceName(first.surface)}, 꼴등은 {surfaceName(last.surface)}</h3>
            <p>
              매주 부른 코인을 같은 금액씩 사서 한 주 들고 있었다면 {surfaceName(first.surface)}는 주 평균 <Pct n={first.meanPct} />,{" "}
              {surfaceName(last.surface)}는 <Pct n={last.meanPct} />입니다. 표본은 각각 {first.samples}번과 {last.samples}번입니다.
            </p>
            <Sources questions={slugs} from={scoredWeeks[0]!} to={scoredWeeks.at(-1)!} />
          </article>
        )}
      </div>
    </section>
  );
}
