"use client";

import { useState } from "react";
import { clampAmount } from "../lib/share";

/** 문장 속 단어처럼 보이지만 실제로는 기본 select라 휴대폰·키보드·화면 낭독기에서 그대로 동작한다 */
export function Choice({ label, value, options, onChange, suffix }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void; suffix?: string }) {
  return (
    <span className="nowrap">
      <span className="pick">
        <span aria-hidden="true">{options.find(([v]) => v === value)?.[1]}</span>
        <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
        </select>
      </span>
      {suffix}
    </span>
  );
}

/** 만 원 단위로 받는 금액 칸 */
export function Amount({ value, onChange }: { value: number; onChange: (won: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? String(value / 10_000);
  const commit = () => {
    const n = Number(text);
    if (text !== null && n > 0) onChange(clampAmount(n * 10_000));
    setText(null);
  };
  return (
    <span className="nowrap">
      <input
        className="amount"
        inputMode="numeric"
        aria-label="금액(만 원)"
        value={shown}
        onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 7))}
        onFocus={(e) => e.target.select()}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        style={{ width: `${Math.max(3, shown.length) + 1}ch` }}
      />
      만 원어치
    </span>
  );
}
