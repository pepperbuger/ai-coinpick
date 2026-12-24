"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { STORAGE_BLOCKED } from "../lib/copy";
import { dayLabel, shortDate, signedPct, trend, weekLabel, won } from "../lib/format";
import { calendarFile, coinRecord, ledgerLine, moneyLabel, openWeek, savedMoney, scoredOn, settle, type CoinRecord, type Note } from "../lib/ledger";
import type { SitePayload } from "../lib/payload";
import { SITE_URL, genrankBrand, genrankCategory } from "../lib/site";
import { SURFACES, surfaceName } from "../lib/surfaces";
import { Amount, Choice } from "./fields";
import { Hold } from "./Hold";
import { useLedger } from "./useLedger";

const STRIP_WEEKS = 8;
const LEDGER_URL = `${SITE_URL}/#ledger`;
const man = (amount: number) => `${(amount / 10_000).toLocaleString("ko-KR")}만 원`;

type Props = { payload: SitePayload; popular: string[]; title: ReactNode; fact: ReactNode };

/** 사기 직전: 지난 주들을 꾹 참아 보고, 그 코인의 기록을 확인하고, 이번 주는 안 사고 장부에 적는다 */
export function Front({ payload, popular, title, fact }: Props) {
  const { names } = payload;
  const open = openWeek(payload);
  const [ticker, setTicker] = useState(popular[0] ?? "BTC");
  const [week, setWeek] = useState(open);
  const [amount, setAmount] = useState(1_000_000);
  const [message, setMessage] = useState("");
  const { notes, add, remove } = useLedger(payload);

  // 코인 페이지에서 넘어온 경우
  useEffect(() => {
    const coin = new URLSearchParams(location.search).get("coin");
    if (coin && names[coin]) setTicker(coin);
  }, [names]);

  const record = coinRecord(ticker, payload);
  const buyable = payload.returnWeeks.filter((_, i) => (payload.returns[ticker]?.[i] ?? null) !== null);
  const weekChoices = [open, ...buyable.reverse()];
  const chosenWeek = weekChoices.includes(week) ? week : open;
  const write = () => {
    const ok = add({ ticker, week: chosenWeek, amount });
    setMessage(ok ? `${names[ticker]}, 장부에 적었습니다` : STORAGE_BLOCKED);
  };

  return (
    <>
      <Hold
        payload={payload} ticker={ticker} popular={popular} onTicker={setTicker}
        onWrite={() => add({ ticker, week: open, amount: 1_000_000 })}
        written={notes.some((n) => n.ticker === ticker && n.week === open)}
      >
        {title}
      </Hold>
      {fact}
      <section className="check" id="check">
        <Record ticker={ticker} record={record} payload={payload} />
        <div className="check-write">
          <p className="sentence">
            <Choice
              label="살 뻔한 주"
              value={chosenWeek}
              onChange={setWeek}
              options={weekChoices.map((w) => [w, w === open ? "이번 주" : dayLabel(w)])}
              suffix="에"
            />{" "}
            <strong>{names[ticker]}</strong> <Amount value={amount} onChange={setAmount} /> <span className="nowrap">살 뻔했다</span>
          </p>
          <div className="actions">
            <button type="button" className="btn main" onClick={write}>안 사고 적어 두기</button>
            <span role="status" className="small">{message && <>{message}{notes.length > 0 && <>. <a href="#ledger">장부 보기</a></>}</>}</span>
          </div>
          <p className="source">
            {chosenWeek === open
              ? `${dayLabel(open)} 종가로 적고, ${dayLabel(scoredOn(open))} 월요일에 지킨 돈인지 놓친 돈인지 채점합니다.`
              : `${dayLabel(chosenWeek)} 종가로 적고, ${dayLabel(open)}까지를 바로 채점합니다.`}
          </p>
        </div>
      </section>
      <Book notes={notes} payload={payload} example={{ ticker, week: buyable[0] ?? open, amount }} onRemove={remove} />
    </>
  );
}

function Record({ ticker, record, payload }: { ticker: string; record: CoinRecord; payload: SitePayload }) {
  const name = payload.names[ticker] ?? ticker;
  const slug = payload.slugs[ticker];
  const now = record.weeks.at(-1)!;
  const last = record.weeks.at(-2);
  const everCalled = record.weeks.some((w) => w.surfaces.length > 0);
  return (
    <div className="check-record" aria-live="polite">
      <h2>{name}, AI가 부른 주마다 샀다면</h2>
      {everCalled ? (
        <p>
          이번 주 AI {SURFACES.length}곳 중 <strong>{now.surfaces.length}곳</strong>이 불렀습니다{last && `(지난주 ${last.surfaces.length}곳)`}.{" "}
          {record.scored > 0 && <>전에 부른 {record.scored}주 가운데 다음 주에 오른 건 <strong>{record.rose === 0 ? "한 번도 없습니다" : `${record.rose}번`}</strong>{record.rose > 0 && "입니다"}.</>}
        </p>
      ) : (
        <p>AI {SURFACES.length}곳이 {record.weeks.length}주 동안 <strong>한 번도 부르지 않은 코인</strong>입니다.</p>
      )}
      <Strip weeks={record.weeks.slice(-STRIP_WEEKS)} open={openWeek(payload)} />
      {record.meanPct !== null && (
        <p>
          부른 주마다 사서 한 주 들고 있었다면 평균 <span className={`num ${trend(record.meanPct)}`}>{signedPct(record.meanPct)}</span>, 같은 주 비트코인은{" "}
          <span className={`num ${trend(record.bitcoinMeanPct!)}`}>{signedPct(record.bitcoinMeanPct!)}</span>입니다.
        </p>
      )}
      <p className="source">
        <a href={slug ? genrankBrand(slug) : genrankCategory}>GenRank.com {slug ? name : "암호화폐"}</a> {weekLabel(now.week)} 측정까지 · 업비트 종가
        {slug && <> · <a href={`/coin/${ticker}`}>누가 언제 불렀나</a></>}
      </p>
    </div>
  );
}

/** 주마다 한 주 뒤 등락. AI가 부르지 않은 주는 속을 비운다 */
function Strip({ weeks, open }: { weeks: CoinRecord["weeks"]; open: string }) {
  const max = Math.max(...weeks.map((w) => Math.abs(w.pct ?? 0)), 1);
  return (
    <figure>
      <figcaption className="small mute">최근 {weeks.length}주, 부른 AI 수와 한 주 뒤 등락(%). 빈 막대는 부른 AI 없음</figcaption>
      <ol className="strip">
        {weeks.map(({ week, surfaces, pct }) => (
          <li key={week} title={surfaces.map(surfaceName).join(", ") || "부른 AI 없음"}>
            <span className="strip-plot" aria-hidden="true">
              {pct !== null && (
                <span className={`strip-bar ${trend(pct)} ${surfaces.length === 0 ? "hollow" : ""}`} style={{ height: `${(Math.abs(pct) / max) * 50}%` }} />
              )}
            </span>
            <span className={`num ${pct === null ? "mute" : trend(pct)}`}>{pct !== null ? signedPct(pct, "", 1) : week === open ? "채점 전" : "상장 전"}</span>
            <span>{surfaces.length}곳</span>
            <span className="mute">{shortDate(week)}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

function Book({ notes, payload, example, onRemove }: { notes: Note[]; payload: SitePayload; example: Note; onRemove: (n: Note) => void }) {
  const total = savedMoney(notes, payload);
  return (
    <section id="ledger">
      <h2>안 산 코인 장부</h2>
      {notes.length === 0 ? (
        <Example note={example} payload={payload} />
      ) : (
        <>
          {total === null ? (
            <p>적어 둔 코인 {notes.length}개. 첫 채점은 {dayLabel(scoredOn(openWeek(payload)))} 월요일입니다.</p>
          ) : (
            <>
              <p>안 사서 {moneyLabel(total)}, {dayLabel(openWeek(payload))} 종가까지</p>
              <p className="result-value book-total">{won(Math.abs(total))}</p>
            </>
          )}
          <table className="book">
            <thead><tr><th>안 산 코인</th><th className="r">그 뒤</th><th className="r">안 사서</th><th><span className="sr">지우기</span></th></tr></thead>
            <tbody>
              {notes.map((n) => <Row key={`${n.ticker}${n.week}`} note={n} payload={payload} onRemove={() => onRemove(n)} />)}
            </tbody>
          </table>
          <BookActions notes={notes} payload={payload} />
        </>
      )}
      <p className="source">
        장부는 이 기기에만 저장되고 서버로 보내지 않습니다. 부른 AI 수: <a href={genrankCategory}>GenRank.com 암호화폐</a> {weekLabel(payload.weeks.at(-1)!)} 측정 · 시세: 업비트 종가
      </p>
    </section>
  );
}

function Example({ note, payload }: { note: Note; payload: SitePayload }) {
  const r = settle(note, payload);
  return (
    <>
      <p>아직 적은 코인이 없습니다. 적어 두면 매주 월요일에 채점합니다.</p>
      {r.status === "scored" && (
        <p className="book-example">
          {dayLabel(note.week)}에 {payload.names[note.ticker]} {man(note.amount)}어치를 안 사고 적어 뒀다면, 지금{" "}
          <strong>{moneyLabel(-r.profit)} <span className="num">{won(Math.abs(r.profit))}</span></strong>
        </p>
      )}
    </>
  );
}

function Row({ note, payload, onRemove }: { note: Note; payload: SitePayload; onRemove: () => void }) {
  const r = settle(note, payload);
  const name = payload.names[note.ticker]!;
  const calls = payload.calls[note.ticker] && coinRecord(note.ticker, payload).weeks.at(-1)!.surfaces.length;
  return (
    <tr>
      <td>
        <span className="coin-name">{payload.slugs[note.ticker] ? <a href={`/coin/${note.ticker}`}>{name}</a> : name}</span>
        <span className="coin-sub">{shortDate(note.week)} · {man(note.amount)}</span>
        <span className="coin-sub">이번 주 AI {calls ?? 0}곳이 부름</span>
      </td>
      {r.status === "scored" ? (
        <>
          <td className="r num">
            <span className={trend(r.returnPct)}>{signedPct(r.returnPct)}</span>
            <span className="coin-sub">비트코인 {signedPct(r.bitcoinPct)}</span>
          </td>
          <td className="r"><span className="num">{won(Math.abs(r.profit))}</span><span className="coin-sub">{moneyLabel(-r.profit)}</span></td>
        </>
      ) : (
        <td className="r mute" colSpan={2}>{r.status === "waiting" ? `${dayLabel(r.scoredOn)} 채점` : "그 주 시세 없음"}</td>
      )}
      <td className="r"><button type="button" className="remove" onClick={onRemove} aria-label={`${name} ${dayLabel(note.week)} 줄 지우기`}>×</button></td>
    </tr>
  );
}

function BookActions({ notes, payload }: { notes: Note[]; payload: SitePayload }) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const say = (text: string) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 5000);
  };
  const day = scoredOn(openWeek(payload));
  const compact = day.replaceAll("-", "");
  const google = `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE", text: "안 산 코인 장부 채점", dates: `${compact}T030000Z/${compact}T031000Z`, details: LEDGER_URL,
  })}`;

  const saveFile = () => {
    const url = URL.createObjectURL(new Blob([calendarFile(day, LEDGER_URL)], { type: "text/calendar" }));
    Object.assign(document.createElement("a"), { href: url, download: `coinpick-${day}.ics` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    say("받은 파일을 열면 달력에 들어갑니다");
  };
  const send = async () => {
    const text = ledgerLine(notes, payload, payload.names);
    try {
      if (navigator.share) await navigator.share({ text, url: SITE_URL });
      else {
        await navigator.clipboard.writeText(`${text} ${SITE_URL}`);
        say("붙여 넣을 수 있게 복사했습니다");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") say("보내지 못했습니다. 화면을 캡처해 주세요");
    }
  };

  return (
    <div className="actions">
      <button type="button" className="btn main" onClick={saveFile}>{dayLabel(day)} 채점, 달력에 넣기</button>
      <button type="button" className="btn" onClick={send}>장부 보내기</button>
      <a className="small" href={google} target="_blank" rel="noreferrer">구글 캘린더로 넣기</a>
      <span role="status" className="small">{message}</span>
    </div>
  );
}
