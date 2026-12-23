import type { Metadata } from "next";
import { Findings } from "../components/Findings";
import { Simulator } from "../components/Simulator";
import { ThisWeek } from "../components/ThisWeek";
import { coins, defaultState, firstWeek, payload, questionPicks, weeks } from "../lib/data";
import { dayLabel } from "../lib/format";
import { SCORED_QUESTIONS } from "../lib/questions";
import { MIN_WEEKS_NOTE } from "../lib/copy";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const question = SCORED_QUESTIONS[0]!.slug;
  return (
    <>
      <div className="lede">
        <h1>AI 6곳이 유망하다던 코인, <span className="nowrap">{dayLabel(firstWeek)}에</span> 샀으면 지금 얼마일까</h1>
        <p>ChatGPT, Claude, Gemini, 구글, 네이버 AI가 그 주에 부른 코인을 업비트 종가로 채점했습니다. 밑줄 친 단어를 눌러 조건을 바꿔 보세요.</p>
      </div>
      <Simulator payload={payload} initial={{ question, picks: questionPicks(question) }} defaults={defaultState(question)} />
      <Findings />
      <ThisWeek />
      <section>
        <h2>AI가 부른 코인 {coins.length}개</h2>
        <p className="mute">{weeks.length}주 동안 답변에 나온 횟수 순. {MIN_WEEKS_NOTE(weeks.length)}</p>
        <ul className="coin-list">
          {coins.map((c) => (
            <li key={c.ticker}>
              <a href={`/coin/${c.ticker}`}>{c.name}<span className="num mute">{c.mentions.length}회</span></a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
