import { coinName, picks, returns, weeks } from "../lib/data";
import { riseRate, stubbornCalls, surfaceRanking } from "../lib/findings";
import { dayLabel, signedPct, trend, weekRange } from "../lib/format";
import { SCORED_QUESTIONS, questionOf } from "../lib/questions";
import { CONSENSUS_MIN } from "../lib/score";
import { genrankBrand, genrankQuestion } from "../lib/site";
import { surfaceName } from "../lib/surfaces";

const slugs = SCORED_QUESTIONS.map((q) => q.slug);
const rate = ({ count, rose }: { count: number; rose: number }) => Math.round((rose / count) * 100);
const Pct = ({ n }: { n: number }) => <span className={`num ${trend(n)}`}>{signedPct(n)}</span>;

function Sources({ questions, from, to }: { questions: string[]; from: string; to: string }) {
  return (
    <>
      <p className="source">근거: GenRank.com {weekRange(from, to)} 측정</p>
      <div className="links">
        {questions.map((q) => <a key={q} href={genrankQuestion(q)}>GenRank.com {questionOf(q)!.label} 답변</a>)}
      </div>
    </>
  );
}

/** 가장 먼저 보여 주는 발견: 6곳이 다 불러도 오를 확률은 아무 코인이나 고른 것과 비슷했다 */
export function RiseFact() {
  const rise = riseRate(picks, returns, slugs);
  if (!rise) return null;
  const [all, market] = [rate(rise.all), rate(rise.market)];
  return (
    <section className="fact">
      <h2>AI 6곳이 다 부른 코인, 다음 주에 오른 건 <span className="nowrap">{rise.all.count}번 중 {rise.all.rose}번</span></h2>
      <div className="ticks" role="img" aria-label={`${rise.all.count}번 중 ${rise.all.rose}번 상승`}>
        {Array.from({ length: rise.all.count }, (_, i) => <span key={i} className={i < rise.all.rose ? "rose" : ""} />)}
      </div>
      <p>
        {all}%입니다. 같은 주 업비트 원화마켓 코인 전체도 {market}%였습니다.
        {Math.abs(all - market) <= 5 && " 6곳이 다 불렀다는 사실만으로는 아무 코인이나 고른 것과 구별되지 않았습니다."}
      </p>
      <Sources questions={rise.questions} from={rise.weeks[0]!} to={rise.weeks.at(-1)!} />
    </section>
  );
}

/** 빌드할 때마다 data/*.json에서 다시 계산하는 나머지 발견 */
export function Findings() {
  const stubborn = stubbornCalls(picks, returns, slugs, 10);
  const ranking = surfaceRanking(picks, returns, slugs);
  const [first, last] = [ranking[0], ranking.at(-1)];
  const scoredWeeks = weeks.filter((w) => returns.some((r) => r.week === w));
  if (scoredWeeks.length === 0) return null;

  return (
    <section>
      <h2>AI 답변과 시세를 겹쳐 보니</h2>
      <p className="mute">질문 {slugs.length}개의 답변 전체를 매주 다시 계산합니다.</p>
      <div className="news">
        {stubborn && (
          <article>
            <h3>한 주에 {stubborn.dropPct}% 넘게 빠져도 {stubborn.drops}번 중 {stubborn.again}번은 다음 주에 또 불렀다</h3>
            <p>
              AI {CONSENSUS_MIN}곳 이상이 부른 코인이 크게 빠진 다음 주, 같은 질문의 답입니다. 그만큼 빠지지 않았을 때는 {stubborn.calm.count}번 중 {stubborn.calm.again}번 또 불렀습니다.
              {stubborn.worst && (
                <>
                  {" "}가장 크게 빠지고도 또 불린 코인은{" "}
                  {stubborn.worst.genrankSlug ? <a href={genrankBrand(stubborn.worst.genrankSlug)}>{coinName(stubborn.worst.ticker)}</a> : coinName(stubborn.worst.ticker)}
                  ({dayLabel(stubborn.worst.week)}부터 한 주 <Pct n={stubborn.worst.pct} />, 부른 AI {stubborn.worst.before}곳에서 {stubborn.worst.after}곳)입니다.
                </>
              )}
            </p>
            <Sources questions={stubborn.questions} from={stubborn.weeks[0]!} to={stubborn.weeks.at(-1)!} />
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
