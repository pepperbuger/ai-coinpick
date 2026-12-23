"use client";

import { useState } from "react";
import { MAX_MINE } from "../lib/share";

const QUICK = ["BTC", "XRP", "ETH", "DOGE"];

export function CoinFinder({ names, mine, onChange }: { names: Record<string, string>; mine: string[]; onChange: (mine: string[]) => void }) {
  const [query, setQuery] = useState("");
  const full = mine.length >= MAX_MINE;
  const q = query.trim().toLowerCase().replaceAll(" ", "");
  const rank = (ticker: string, name: string) =>
    ticker.toLowerCase() === q || name === q ? 0 : ticker.toLowerCase().startsWith(q) || name.startsWith(q) ? 1 : 2;
  const found = q
    ? Object.entries(names)
        .filter(([t, n]) => !mine.includes(t) && (t.toLowerCase().includes(q) || n.toLowerCase().includes(q)))
        .sort((a, b) => rank(...a) - rank(...b))
        .slice(0, 5)
    : [];
  const add = (ticker: string) => {
    onChange([...mine, ticker]);
    setQuery("");
  };

  return (
    <>
      <div className="finder">
        <label className="sr" htmlFor="coin-search">내 코인 찾기</label>
        <input
          id="coin-search"
          type="search"
          autoComplete="off"
          placeholder={full ? "3개를 다 골랐습니다" : "코인 이름이나 티커 (예: 도지, XRP)"}
          disabled={full}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && found[0]) add(found[0][0]);
            if (e.key === "Escape") setQuery("");
          }}
        />
        {q && (
          <ul>
            {found.map(([ticker, name]) => (
              <li key={ticker}>
                <button type="button" onClick={() => add(ticker)}>
                  {name} <span className="num mute">{ticker}</span>
                </button>
              </li>
            ))}
            {found.length === 0 && <li className="none">업비트 원화마켓에 그런 코인이 없습니다</li>}
          </ul>
        )}
      </div>
      <div className="chips">
        {mine.map((t) => (
          <button key={t} type="button" className="chip on" onClick={() => onChange(mine.filter((m) => m !== t))} aria-label={`${names[t]} 빼기`}>
            {names[t]} ×
          </button>
        ))}
        {!full &&
          QUICK.filter((t) => !mine.includes(t) && names[t]).map((t) => (
            <button key={t} type="button" className="chip" onClick={() => add(t)}>
              + {names[t]}
            </button>
          ))}
      </div>
    </>
  );
}
