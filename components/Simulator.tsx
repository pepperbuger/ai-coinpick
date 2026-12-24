"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { STORAGE_BLOCKED } from "../lib/copy";
import { drawCard } from "../lib/card";
import { addDays } from "../lib/dates";
import { dayLabel, signedPct, signedWon, trend, weekLabel, won } from "../lib/format";
import { openWeek, scoredOn } from "../lib/ledger";
import { unpackReturns, type QuestionPicks, type SitePayload } from "../lib/payload";
import { SCORED_QUESTIONS, questionOf } from "../lib/questions";
import { score, scoreCoins, tallyCoins, type ScoreResult } from "../lib/score";
import { CONSENSUS_CHOICES, decodeState, encodeState, type SimState } from "../lib/share";
import { genrankBrand, genrankQuestion } from "../lib/site";
import { SURFACES } from "../lib/surfaces";
import { Chart, type Line } from "./Chart";
import { CoinFinder } from "./CoinFinder";
import { Amount, Choice } from "./fields";
import { DataError, EmptyResult, LoadingResult, PendingResult, SkippedList } from "./states";
import { useLedger } from "./useLedger";
import { usePicks } from "./usePicks";

type Ok = Extract<ScoreResult, { status: "ok" }>;

const consensusLabel = (n: number) => (n === SURFACES.length ? "6곳 모두가" : `${n}곳 이상이 같이`);
const surfaceLabels: Record<string, string> = {
  chatgpt: "ChatGPT가",
  claude: "Claude가",
  gemini: "Gemini가",
  "google-ai-overview": "구글 AI 개요가",
  "naver-ai-briefing": "네이버 AI 브리핑이",
  "naver-ai-tab": "네이버 AI탭이",
};

export function Simulator({ payload, initial, defaults }: { payload: SitePayload; initial: QuestionPicks; defaults: SimState }) {
  const [state, setState] = useState(defaults);
  const { names, slugs, weeks } = payload;

  // 정적 HTML은 기본값으로 만들고, 공유 링크의 선택은 브라우저에서 되살린다
  useEffect(() => {
    if (!location.search) return;
    setState(decodeState(location.search, defaults, { weeks, tickers: new Set(Object.keys(names)) }));
  }, [defaults, names, weeks]);

  const update = (change: Partial<SimState>) => {
    const next = { ...state, ...change };
    setState(next);
    history.replaceState(null, "", `?${encodeState(next)}`);
  };

  const loadedPicks = usePicks(state.question, initial);
  const picks = loadedPicks.status === "ready" ? loadedPicks.picks : null;
  const returns = useMemo(() => unpackReturns(payload), [payload]);
  const ai = useMemo(() => (picks ? score(state, { picks, returns }) : null), [picks, returns, state]);
  const mine = useMemo(
    () =>
      state.mine.length > 0
        ? scoreCoins(state.mine.map((t) => ({ ticker: t, name: names[t] ?? t, genrankSlug: null })), state, returns)
        : null,
    [names, returns, state],
  );
  const reset = () => update({ surface: "consensus", consensusMin: 3, startWeek: weeks[0]! });
  const pending = ai?.status === "ok" && ai.weeksHeld === 0;

  return (
    <div className="sim" id="calc">
      <div>
        <h2 className="sr">조건 고르기</h2>
        <Sentence state={state} weeks={weeks} update={update} />
        <div style={{ marginTop: 22 }} aria-live="polite">
          {loadedPicks.status === "loading" && <LoadingResult />}
          {loadedPicks.status === "slow" && <LoadingResult slow />}
          {loadedPicks.status === "error" && <DataError onRetry={loadedPicks.retry} />}
          {ai?.status === "empty" && <EmptyResult skipped={ai.skipped} onReset={reset} />}
          {pending && (
            <PendingResult
              scoredOn={addDays(state.startWeek, 7)}
              coins={ai.contributions.map((c) => names[c.ticker] ?? c.name).join(", ")}
            />
          )}
          {ai?.status === "ok" && !pending && <Headline ai={ai} state={state} />}
        </div>
      </div>

      {ai?.status === "ok" && !pending && picks && (
        <div>
          <Chart
            amount={state.amount}
            dates={ai.series.map((p) => p.date)}
            lines={[
              { id: "ai", name: "AI 픽", values: ai.series.map((p) => p.value), style: "solid" },
              { id: "btc", name: "비트코인", values: ai.series.map((p) => p.bitcoin), style: "dashed" },
              ...(mine?.status === "ok"
                ? [{ id: "me", name: "내 코인", values: mine.series.map((p) => p.value), style: "dotted" } satisfies Line]
                : []),
            ]}
          />
          <div style={{ marginTop: 26 }}>
            <Quotes ai={ai} state={state} picks={picks} names={names} slugs={slugs} />
          </div>
        </div>
      )}

      {!pending && <Duel ai={ai} mine={mine} state={state} payload={payload} onMine={(m) => update({ mine: m })} />}
    </div>
  );
}

function Sentence({ state, weeks, update }: { state: SimState; weeks: string[]; update: (c: Partial<SimState>) => void }) {
  const ai = state.surface === "consensus" ? String(state.consensusMin) : state.surface;

  return (
    <p className="sentence">
      AI에게{" "}
      <Choice
        label="질문"
        value={state.question}
        onChange={(question) => update({ question })}
        options={SCORED_QUESTIONS.map((q) => [q.slug, q.label])}
        suffix="을"
      />{" "}
      묻고,{" "}
      <Choice
        label="AI 서비스"
        value={ai}
        onChange={(v) =>
          update(/^\d$/.test(v) ? { surface: "consensus", consensusMin: Number(v) } : { surface: v as SimState["surface"] })
        }
        options={[
          ...CONSENSUS_CHOICES.map((n): [string, string] => [String(n), consensusLabel(n)]),
          ...SURFACES.map((s): [string, string] => [s.id, surfaceLabels[s.id]!]),
        ]}
      />{" "}
      부른 코인을{" "}
      <Choice
        label="시작 주"
        value={state.startWeek}
        onChange={(startWeek) => update({ startWeek })}
        options={weeks.map((w) => [w, dayLabel(w)])}
        suffix="에"
      />{" "}
      <Amount value={state.amount} onChange={(amount) => update({ amount })} />{" "}
      사서{" "}
      <Choice
        label="방식"
        value={state.rebalance ? "switch" : "hold"}
        onChange={(v) => update({ rebalance: v === "switch" })}
        options={[["hold", "그대로 들고 있었다면"], ["switch", "매주 새 픽으로 갈아탔다면"]]}
      />
    </p>
  );
}

function Headline({ ai, state }: { ai: Ok; state: SimState }) {
  const gap = ai.vsBitcoinPctPoint;
  return (
    <>
      <p className="result-value">{won(ai.value)}</p>
      <p className={`result-pct ${trend(ai.returnPct)}`}>
        {signedPct(ai.returnPct)} <span className="small">({signedWon(ai.profit)})</span>
      </p>
      <p className="result-note">
        비트코인만 샀으면 <span className="num">{won(ai.bitcoin.value)}</span>{" "}
        <span className={`num ${trend(ai.bitcoin.returnPct)}`}>{signedPct(ai.bitcoin.returnPct)}</span>.{" "}
        {trend(gap) === "flat" ? "비트코인과 같습니다." : `AI 픽이 ${Math.abs(gap).toFixed(2)}%p ${gap > 0 ? "높습니다" : "낮습니다"}.`}
      </p>
      <p className="source">
        <a href={genrankQuestion(state.question)}>GenRank.com {questionOf(state.question)!.label}</a> {weekLabel(state.startWeek)} 측정 · 업비트 {dayLabel(ai.endWeek)} 종가 ·{" "}
        {ai.weeksHeld}주 보유 · 수수료 제외
      </p>
      <SkippedList skipped={ai.skipped} />
    </>
  );
}

function Quotes({ ai, state, picks, names, slugs }: { ai: Ok; state: SimState; picks: QuestionPicks["picks"]; names: Record<string, string>; slugs: Record<string, string> }) {
  const tally = new Map(tallyCoins(picks, state.question, state.startWeek).map((t) => [t.coin.ticker, t.surfaces.length]));
  const max = Math.max(...ai.contributions.map((c) => Math.abs(c.profit)), 1);
  const stake = state.amount / ai.contributions.length;
  return (
    <table>
      <caption>{state.rebalance ? "갈아타는 동안 코인별로 벌고 깎은 돈" : "코인별로 벌고 깎은 돈"}</caption>
      <thead>
        <tr>
          <th>코인</th>
          {!state.rebalance && <th className="r">부른 AI</th>}
          {!state.rebalance && <th className="r">수익률</th>}
          <th className="r" style={{ width: "38%" }}>손익</th>
        </tr>
      </thead>
      <tbody>
        {ai.contributions.map((c) => {
          const name = names[c.ticker] ?? c.name;
          const pct = (c.profit / stake) * 100;
          return (
            <tr key={c.ticker}>
              <td>
                {slugs[c.ticker] ? (
                  <a className="coin-name" href={genrankBrand(slugs[c.ticker]!)}>{name}</a>
                ) : (
                  <span className="coin-name">{name}</span>
                )}
                <span className="coin-sub">
                  <span className="num">{c.ticker}</span>
                  {slugs[c.ticker] && <> · <a className="nowrap" href={`/coin/${c.ticker}`}>불린 기록</a></>}
                </span>
              </td>
              {!state.rebalance && <td className="r num">{tally.get(c.ticker)}곳</td>}
              {!state.rebalance && <td className={`r num ${trend(pct)}`}>{signedPct(pct)}</td>}
              <td className="r num">
                <span className={trend(c.profit)}>{signedWon(c.profit)}</span>
                <span className={`bar ${trend(c.profit)}`} style={{ width: `${(Math.abs(c.profit) / max) * 100}%` }} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function verdictOf(ai: Ok, mine: Ok): string {
  const gap = mine.returnPct - ai.returnPct;
  if (trend(gap) === "flat") return "비겼습니다";
  return gap > 0 ? `내가 ${gap.toFixed(2)}%p 차이로 이겼습니다` : `AI가 ${(-gap).toFixed(2)}%p 차이로 이겼습니다`;
}

function Duel({ ai, mine, state, payload, onMine }: { ai: ScoreResult | null; mine: ScoreResult | null; state: SimState; payload: SitePayload; onMine: (m: string[]) => void }) {
  const { names } = payload;
  const aiOk = ai?.status === "ok" ? ai : null;
  const mineOk = mine?.status === "ok" ? mine : null;
  const myNames = mineOk?.contributions.map((c) => names[c.ticker] ?? c.name).join(", ") ?? "";
  return (
    <div className="duel wide">
      <h2>나 대 AI</h2>
      <p>내 코인 3개까지. 같은 날 같은 금액으로 사서 {state.rebalance ? "나는 그대로 들고, AI는 매주 갈아탑니다." : "그대로 들고 있습니다."}</p>
      <CoinFinder id="coin-search" label="내 코인 찾기" names={names} mine={state.mine} onChange={onMine} />
      {mine && <SkippedList skipped={mine.skipped} />}
      {mine?.status === "empty" && <p className="verdict">고른 코인이 모두 그 주에 상장 전이라 대결할 수 없습니다</p>}
      {mineOk && aiOk && (
        <>
          <div className="versus">
            <Side title="나" detail={myNames} result={mineOk} />
            <Side title="AI" detail={aiOk.contributions.map((c) => names[c.ticker] ?? c.name).join(", ")} result={aiOk} />
          </div>
          <p className="verdict" role="status">{verdictOf(aiOk, mineOk)}</p>
          <Rematch state={state} payload={payload} />
        </>
      )}
      {aiOk && <ShareActions ai={aiOk} mine={mineOk} myNames={myNames} state={state} names={names} />}
    </div>
  );
}

/** 대결이 끝난 코인을 이번 주 종가로 장부에 적어 다음 주에 다시 채점한다 */
function Rematch({ state, payload }: { state: SimState; payload: SitePayload }) {
  const { notes, add } = useLedger(payload);
  const [failed, setFailed] = useState(false);
  const week = openWeek(payload);
  const written = state.mine.every((t) => notes.some((n) => n.ticker === t && n.week === week));
  if (written) return <p className="small">장부에 적었습니다. {dayLabel(scoredOn(week))}에 채점합니다. <a href="/#ledger">안 산 코인 장부 보기</a></p>;
  return (
    <div className="actions">
      <button type="button" className="btn" onClick={() => setFailed(!add(...state.mine.map((ticker) => ({ ticker, week, amount: state.amount }))))}>
        내 코인, 이번 주는 안 사고 장부에 적기
      </button>
      {failed && <span role="status" className="small">{STORAGE_BLOCKED}</span>}
    </div>
  );
}

function Side({ title, detail, result }: { title: string; detail: string; result: Ok }) {
  return (
    <div>
      {title}
      <strong>{won(result.value)}</strong>
      <span className={`num ${trend(result.returnPct)}`}>{signedPct(result.returnPct)}</span>
      <p className="small mute">{detail}</p>
    </div>
  );
}

function ShareActions({ ai, mine, myNames, state, names }: { ai: Ok; mine: Ok | null; myNames: string; state: SimState; names: Record<string, string> }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const say = (text: string) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 5000);
  };
  const who = state.surface === "consensus" ? consensusLabel(state.consensusMin) : surfaceLabels[state.surface];

  const save = async () => {
    setBusy(true);
    try {
      const blob = await drawCard({
        sentence: `AI에게 ${questionOf(state.question)!.label}을 묻고 ${who} 부른 코인을 ${state.rebalance ? "매주 갈아탔다면" : "사서 들고 있었다면"}`,
        startDate: ai.startWeek,
        endDate: ai.endWeek,
        weekLabel: `${weekLabel(ai.startWeek)} 측정`,
        rows: [
          ...(mine ? [{ name: "나", detail: myNames, value: mine.value, returnPct: mine.returnPct }] : []),
          { name: "AI 픽", detail: ai.contributions.map((c) => names[c.ticker] ?? c.name).join(", "), value: ai.value, returnPct: ai.returnPct },
          { name: "비트코인만", detail: "", value: ai.bitcoin.value, returnPct: ai.bitcoin.returnPct },
        ],
        verdict: mine ? verdictOf(ai, mine) : null,
        site: location.host,
      });
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement("a"), { href: url, download: `ai-coin-pick-${ai.startWeek}.png` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      say("결과 카드를 저장했습니다");
    } catch {
      say("카드를 만들지 못했습니다. 화면을 캡처해 주세요");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    const url = `${location.origin}/?${encodeState(state)}`;
    try {
      await navigator.clipboard.writeText(url);
      say("링크를 복사했습니다");
    } catch {
      window.prompt("이 링크를 복사하세요", url);
    }
  };

  return (
    <div className="actions">
      <button className="btn main" onClick={save} disabled={busy}>{busy ? "그리는 중" : "결과 카드 저장"}</button>
      <button className="btn" onClick={copy}>링크 복사</button>
      <span role="status" className="small">{message}</span>
    </div>
  );
}
