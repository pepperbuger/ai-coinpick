"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { STORAGE_BLOCKED } from "../lib/copy";
import { dayLabel, shortDate, trend, weekRange, won } from "../lib/format";
import { holdRounds, keptAfter, receiptOf, rowText, type Receipt } from "../lib/hold";
import { moneyLabel, openWeek, scoredOn } from "../lib/ledger";
import type { SitePayload } from "../lib/payload";
import { drawReceipt } from "../lib/receipt";
import { genrankBrand, genrankCategory } from "../lib/site";
import { SURFACES } from "../lib/surfaces";
import { CoinFinder } from "./CoinFinder";

const STEP_MS = 850;
/** 이보다 짧으면 산 것이 아니라 잘못 누른 것으로 본다 */
const TAP_MS = 400;
const AMOUNT = 1_000_000;
const SHORT: Record<string, string> = {
  chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini", "google-ai-overview": "구글",
  "naver-ai-briefing": "네이버 브리핑", "naver-ai-tab": "네이버 탭",
};

/** hold: 누르는 중, step: 단추로 한 주씩, done: boughtAt이 null이면 끝까지 참음 */
type Play = { phase: "idle" | "hold" | "step"; passed: number } | { phase: "done"; passed: number; boughtAt: number | null };
const IDLE: Play = { phase: "idle", passed: 0 };

type Props = {
  payload: SitePayload;
  ticker: string;
  popular: string[];
  onTicker: (ticker: string) => void;
  /** 이번 주 종가로 장부에 적는다. 저장하지 못하면 false */
  onWrite: () => boolean;
  written: boolean;
  children: ReactNode;
};

/** 누르고 있으면 참는 것, 떼면 그 주에 산 것. 지난 주들이 지나가며 영수증이 찍힌다 */
export function Hold({ payload, ticker, popular, onTicker, onWrite, written, children }: Props) {
  const [play, setPlay] = useState<Play>(IDLE);
  const [hint, setHint] = useState("");
  const [searching, setSearching] = useState(false);
  const pressedAt = useRef(0);
  const rounds = holdRounds(ticker, payload);
  const name = payload.names[ticker] ?? ticker;
  const holding = play.phase === "hold";
  const now = rounds[play.passed];

  useEffect(() => setPlay(IDLE), [ticker]);

  useEffect(() => {
    if (!holding) return;
    const timer = setInterval(() => {
      navigator.vibrate?.(12);
      setPlay((p) => {
        if (p.phase !== "hold") return p;
        const passed = p.passed + 1;
        return passed >= rounds.length ? { phase: "done", passed, boughtAt: null } : { phase: "hold", passed };
      });
    }, STEP_MS);
    // 전화가 오거나 다른 창으로 가면 산 것으로 치지 않고 처음으로 돌린다
    const cancel = () => {
      setPlay(IDLE);
      setHint("화면이 끊겨 처음으로 돌렸습니다");
    };
    addEventListener("blur", cancel);
    addEventListener("pointercancel", cancel);
    return () => {
      clearInterval(timer);
      removeEventListener("blur", cancel);
      removeEventListener("pointercancel", cancel);
    };
  }, [holding, rounds.length]);

  const press = () => {
    if (play.phase !== "idle") return;
    pressedAt.current = Date.now();
    setHint("");
    setPlay({ phase: "hold", passed: 0 });
  };
  const release = () => {
    if (play.phase !== "hold") return;
    if (Date.now() - pressedAt.current < TAP_MS) {
      setPlay(IDLE);
      setHint("톡 치지 말고 꾹 누르고 계세요");
    } else setPlay({ phase: "done", passed: play.passed, boughtAt: play.passed });
  };
  const next = () => {
    const passed = play.passed + 1;
    setPlay(passed >= rounds.length ? { phase: "done", passed, boughtAt: null } : { phase: "step", passed });
  };

  const saved = keptAfter(rounds, play.passed, AMOUNT);
  const receipt = play.phase === "done" ? receiptOf(ticker, rounds, play.boughtAt, AMOUNT) : null;
  const called = now?.surfaces ?? [];

  return (
    <div className="hold">
      <div className="hold-text">
        {children}
        <CoinFinder
          id="hold-search" label="참아 볼 코인 찾기" names={payload.names} mine={[ticker]} quick={popular} single hidden={!searching}
          onChange={([t]) => { if (t) onTicker(t); setSearching(false); }}
          more={<button type="button" className="chip" aria-expanded={searching} onClick={() => setSearching(!searching)}>다른 코인</button>}
        />
      </div>

      <div className="stage" data-phase={play.phase}>
        <div className="stage-window">
          {receipt ? (
            <Paper receipt={receipt} name={name} payload={payload} />
          ) : (
            <div className="paper">
              <PaperHead title={play.phase === "idle" ? "안 산 영수증" : "참는 중"} item={name} ticker={ticker} quantity="?" />
              {play.phase === "idle" ? (
                <p className="paper-wait">
                  {rounds.length > 0 ? `${dayLabel(rounds[0]!.week)}부터 ${rounds.length}주, 100만 원이 있습니다` : "아직 지난 종가가 없는 코인입니다"}
                </p>
              ) : (
                <ol>
                  {rounds.slice(0, play.passed + 1).map((r, i) => (
                    <li key={r.week}>
                      <Line row={{ week: r.week, date: shortDate(r.week), calls: r.surfaces.length, pct: r.pct, mark: "" }} pending={i === play.passed} />
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
        <div className="slot" aria-hidden="true" />

        <noscript><p className="stage-note">자바스크립트가 꺼져 있어 단추를 누를 수 없습니다. 아래 주별 기록과 질문별 성적은 그대로 볼 수 있습니다.</p></noscript>

        {!receipt && rounds.length > 0 && (
          <>
            <ul className="callers" aria-label="이 주에 부른 AI">
              {SURFACES.map((s) => (
                <li key={s.id} className={play.phase !== "idle" && called.includes(s.id) ? "on" : ""}>{SHORT[s.id]}</li>
              ))}
            </ul>
            {play.phase === "step" ? (
              <div className="step">
                <button type="button" className="key" onClick={next}>한 주 더 참기</button>
                <button type="button" className="key" onClick={() => setPlay({ phase: "done", passed: play.passed, boughtAt: play.passed })}>여기서 사기</button>
              </div>
            ) : (
              <button
                type="button"
                className="key"
                onPointerDown={(e) => { if (e.button === 0) { e.currentTarget.setPointerCapture(e.pointerId); press(); } }}
                onPointerUp={release}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) press(); } }}
                onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") release(); }}
              >
                {holding ? (
                  <><strong>{moneyLabel(saved)} <span className="num">{won(Math.abs(saved))}</span></strong><span>떼면 {dayLabel(now!.week)}에 산 것</span></>
                ) : (
                  <><strong>꾹 눌러서 참기</strong><span>손을 떼면 그 주에 산 것으로 칩니다</span></>
                )}
              </button>
            )}
            <p className="stage-note" role="status">
              {hint || (play.phase === "idle" && <button type="button" className="plain" onClick={() => setPlay({ phase: "step", passed: 0 })}>누르고 있기 어려우면 한 주씩 넘기기</button>)}
              {play.phase === "step" && `${dayLabel(now!.week)}, 지금까지 ${moneyLabel(saved)} ${won(Math.abs(saved))}`}
            </p>
          </>
        )}
        {receipt && (
          <Done
            receipt={receipt} name={name} onAgain={() => setPlay(IDLE)} onWrite={onWrite} written={written}
            open={openWeek(payload)} measured={weekRange(rounds[0]!.week, rounds.at(-1)!.week)}
          />
        )}
      </div>
    </div>
  );
}

function PaperHead({ title, item, ticker, quantity }: { title: string; item: string; ticker: string; quantity: string }) {
  return (
    <>
      <h2>{title}</h2>
      <p className="paper-item"><span>{item} {ticker}</span><span>{quantity}</span></p>
    </>
  );
}

function Line({ row, pending = false }: { row: Receipt["rows"][number]; pending?: boolean }) {
  const { calls, pct } = rowText(row);
  return (
    <span className={`paper-line ${row.mark === "샀음" ? "bought" : ""}`}>
      <span>{row.date}</span>
      <span>{calls}</span>
      <span>{row.mark}</span>
      <span className={pending ? "" : trend(row.pct)}>{pending ? "…" : pct}</span>
    </span>
  );
}

function Paper({ receipt, name, payload }: { receipt: Receipt; name: string; payload: SitePayload }) {
  const slug = payload.slugs[receipt.ticker];
  return (
    <div className="paper printed" role="status">
      <PaperHead title={receipt.title} item={name} ticker={receipt.ticker} quantity={receipt.quantity} />
      <ol>{receipt.rows.map((r) => <li key={r.week}><Line row={r} /></li>)}</ol>
      <dl>
        {receipt.totals.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        <div className="paper-result"><dt>{receipt.result.label}</dt><dd>{receipt.result.value}</dd></div>
      </dl>
      <p className="paper-foot">
        출처: <a href={slug ? genrankBrand(slug) : genrankCategory}>GenRank.com {slug ? name : "암호화폐"}</a> {weekRange(receipt.rows[0]!.week, receipt.rows.at(-1)!.week)} 측정
        <br />시세: 업비트 종가 · 투자 권유 아님
      </p>
    </div>
  );
}

function Done({ receipt, name, open, measured, onAgain, onWrite, written }: { receipt: Receipt; name: string; open: string; measured: string; onAgain: () => void; onWrite: () => boolean; written: boolean }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      const blob = await drawReceipt(receipt, { name, measured, site: location.host });
      const file = new File([blob], `coinpick-${receipt.ticker}.png`, { type: "image/png" });
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${name} ${receipt.title}. ${receipt.result.label} ${receipt.result.value} ${location.origin}` });
      } else {
        const url = URL.createObjectURL(blob);
        Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        setMessage("영수증을 그림으로 저장했습니다");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setMessage("영수증을 만들지 못했습니다. 화면을 캡처해 주세요");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="done">
      {written ? (
        <p className="done-next">이번 주 {name}, 장부에 적었습니다. {dayLabel(scoredOn(open))} 월요일에 채점합니다. <a href="#ledger">장부 보기</a></p>
      ) : (
        <button type="button" className="key" onClick={() => { if (!onWrite()) setMessage(STORAGE_BLOCKED); }}>
          <strong>이번 주는 진짜로 참기</strong><span>{dayLabel(open)} 종가로 적고 {dayLabel(scoredOn(open))}에 채점</span>
        </button>
      )}
      <div className="done-more">
        <button type="button" className="btn" onClick={send} disabled={busy}>{busy ? "찍는 중" : "영수증 보내기"}</button>
        <button type="button" className="btn" onClick={onAgain}>다시 참기</button>
      </div>
      <p className="stage-note" role="status">{message}</p>
    </div>
  );
}
