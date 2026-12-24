import type { Metadata } from "next";
import { NoticeSamples } from "../../components/NoticeSamples";
import { firstWeek, lastWeek, meta, weeks } from "../../lib/data";
import { addDays } from "../../lib/dates";
import { dayLabel, weekLabel } from "../../lib/format";
import { QUESTIONS } from "../../lib/questions";
import { CONSENSUS_MIN } from "../../lib/score";
import { genrankQuestion } from "../../lib/site";
import { SURFACES } from "../../lib/surfaces";

export const metadata: Metadata = {
  title: "채점 방법과 데이터",
  description: "GenRank.com이 매주 모은 AI 6곳의 답변과 업비트 주봉 종가를 어떻게 맞대어 채점하는지, 무엇을 빼는지 설명합니다.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <>
      <div className="lede"><h1>어떻게 채점하나</h1></div>
      <section>
        <h2>답안지: GenRank.com</h2>
        <div className="prose">
          <p>
            GenRank.com은 매주 일요일 {SURFACES.map((s) => s.name).join(", ")}에 같은 질문을 합니다. 그 답변에 나온 코인을 그대로 가져옵니다.
            지금은 {weekLabel(firstWeek)}부터 {weekLabel(lastWeek)}까지 {weeks.length}주치가 있습니다.
          </p>
          <p>
            “부른 코인”은 답변에 이름이 나온 코인입니다. 조심하라고 언급한 코인도 들어 있으니 추천 목록으로 읽지 마세요.
          </p>
          <p>
            투자 성격의 질문 {QUESTIONS.filter((q) => q.scored).length}개만 채점합니다. 같이 모으는 시가총액 순위, 거래량 순위, 스테이블코인 질문은 사라는 답이 아니라서 뺐습니다.
          </p>
          <div className="links">
            {QUESTIONS.filter((q) => q.scored).map((q) => <a key={q.slug} href={genrankQuestion(q.slug)}>{q.text}</a>)}
          </div>
        </div>
      </section>
      <section>
        <h2>정답지: 업비트 종가</h2>
        <div className="prose">
          <ul>
            <li>측정한 일요일의 종가(월요일 오전 9시)에 사서 마지막 일요일 종가로 평가합니다. 지금은 {dayLabel(meta.pricedThrough)} 종가까지입니다.</li>
            <li>고른 코인을 모두 같은 금액씩 삽니다. 거래 수수료는 넣지 않았습니다.</li>
            <li>“매주 갈아타기”는 매주 그 주 코인으로 전액을 다시 나눕니다. 새로 부른 코인이 없는 주는 그대로 둡니다.</li>
            <li>“같이 부른 코인”의 기본값은 {CONSENSUS_MIN}곳입니다. AI 한두 곳이 답을 비우는 주가 있어 6곳 전부로 두지 않았습니다.</li>
          </ul>
        </div>
      </section>
      <section>
        <h2>빠지는 코인</h2>
        <div className="prose">
          <p>
            업비트 원화마켓에 없는 코인 {meta.notOnUpbitCount}개는 살 수 없어 계산에서 뺍니다. 그 주에 상장 전이던 코인도 뺍니다. 뺀 코인은 결과 아래에 이름을 적습니다.
          </p>
          <p>표본이 {weeks.length}주뿐이고 대부분 하락장이었습니다. 여기서 나온 차이가 앞으로도 이어진다고 볼 근거는 없습니다.</p>
        </div>
      </section>
      <section>
        <h2>갱신</h2>
        <div className="prose">
          <p>매주 월요일 오전 9시 이후 새 답변과 종가를 받아 다시 계산합니다. 마지막 갱신은 {meta.updatedAt.slice(0, 10)}입니다.</p>
        </div>
      </section>
      <section id="notices">
        <h2>안 될 때 이렇게 알립니다</h2>
        <p className="mute">문제가 생기면 그 자리에 뜨는 안내입니다. 아래는 견본이라 단추가 눌리지 않습니다.</p>
        <NoticeSamples lastWeek={lastWeek} scoredOn={addDays(lastWeek, 7)} />
      </section>
    </>
  );
}
