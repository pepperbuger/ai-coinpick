import type { Metadata } from "next";
import { Findings } from "../components/Findings";
import { Ledger } from "../components/Ledger";
import { Simulator } from "../components/Simulator";
import { ThisWeek } from "../components/ThisWeek";
import { coins, defaultState, firstWeek, lastWeek, payload, picks, questionPicks, weeks } from "../lib/data";
import { dayLabel } from "../lib/format";
import { SCORED_QUESTIONS } from "../lib/questions";
import { genrankCategory } from "../lib/site";
import { MIN_WEEKS_NOTE } from "../lib/copy";
import { tallyCoins } from "../lib/score";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const question = SCORED_QUESTIONS[0]!.slug;
  const popular = tallyCoins(picks, question, lastWeek).flatMap((t) => t.coin.ticker ?? []).slice(0, 3);
  return (
    <>
      <div className="lede">
        <h1>AI가 유망하다는 코인, <span className="nowrap">사기 전에</span> 성적부터</h1>
        <p>“AI가 뽑은 유망 코인” 글을 보고 업비트를 열기 직전에. AI가 부를 때마다 샀다면 어떻게 됐을까요.</p>
      </div>
      <Ledger payload={payload} popular={popular} />
      <div className="lede next">
        <h2>AI 말대로 샀다면, {dayLabel(firstWeek)}부터 지금까지</h2>
        <p>ChatGPT, Claude, Gemini, 구글, 네이버 AI가 같이 부른 코인을 업비트 종가로 채점했습니다. 밑줄 친 단어를 눌러 조건을 바꿔 보세요.</p>
      </div>
      <Simulator payload={payload} initial={{ question, picks: questionPicks(question) }} defaults={defaultState(question)} />
      <Findings />
      <ThisWeek />
      <section>
        <h2>AI가 부른 코인 {coins.length}개</h2>
        <p className="mute">{weeks.length}주 동안 <a href={genrankCategory}>GenRank.com 암호화폐</a> 답변에 나온 횟수 순. {MIN_WEEKS_NOTE(weeks.length)}</p>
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
