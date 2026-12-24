import { coinName, lastWeek, payload, picks, returns } from "../lib/data";
import { addDays } from "../lib/dates";
import { dayLabel, weekLabel } from "../lib/format";
import { SCORED_QUESTIONS } from "../lib/questions";
import { CONSENSUS_MIN, tallyCoins } from "../lib/score";
import { genrankBrand, genrankQuestion } from "../lib/site";

/** 아직 채점 전인 이번 주 픽. 다음 주에 다시 올 이유 */
export function ThisWeek() {
  if (returns.some((r) => r.week === lastWeek)) return null;
  return (
    <section>
      <h2>이번 주 답안지, 채점은 {dayLabel(addDays(lastWeek, 8))}</h2>
      <p className="mute">{weekLabel(lastWeek)}에 AI {CONSENSUS_MIN}곳 이상이 같이 부른 코인. 괄호는 부른 AI 수이고, 질문과 코인 이름을 누르면 GenRank.com 원본이 열립니다.</p>
      <div className="scroll" style={{ marginTop: 14 }}>
        <table>
          <tbody>
            {SCORED_QUESTIONS.map((q) => (
              <tr key={q.slug}>
                <td style={{ width: "34%" }}><a href={genrankQuestion(q.slug)}>{q.label}</a></td>
                <td>
                  {tallyCoins(picks, q.slug, lastWeek)
                    .filter((t) => t.surfaces.length >= CONSENSUS_MIN)
                    .map((t, i) => {
                      const slug = t.coin.ticker ? payload.slugs[t.coin.ticker] : t.coin.genrankSlug;
                      const name = t.coin.ticker ? coinName(t.coin.ticker) : t.coin.name;
                      return (
                        <span key={name}>
                          {i > 0 && ", "}
                          {slug ? <a href={genrankBrand(slug)}>{name}</a> : name}({t.surfaces.length})
                        </span>
                      );
                    })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
