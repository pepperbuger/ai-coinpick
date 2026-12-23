"use client";

import { useEffect, useRef, useState } from "react";
import { dayLabel, signedPct, won } from "../lib/format";

export type Line = { id: string; name: string; values: number[]; style: "solid" | "dashed" | "dotted" };

const HEIGHT = 250;
const PAD = { top: 14, right: 74, bottom: 26, left: 44 };
const STROKE = {
  solid: { stroke: "var(--ink)", strokeWidth: 2.5 },
  dashed: { stroke: "#8a8a8a", strokeWidth: 2, strokeDasharray: "7 5" },
  dotted: { stroke: "var(--ink)", strokeWidth: 2.5, strokeDasharray: "0.1 6", strokeLinecap: "round" as const },
};

/** 주별 평가금. 빨강·파랑은 상승·하락에만 쓰므로 선은 모양으로 구분한다 */
export function Chart({ dates, lines, amount }: { dates: string[]; lines: Line[]; amount: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry!.contentRect.width)));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const pcts = lines.map((l) => l.values.map((v) => (v / amount - 1) * 100));
  const { ticks, low, high } = axis(Math.min(0, ...pcts.flat()), Math.max(0, ...pcts.flat()));
  const plotW = width - PAD.left - PAD.right;
  const x = (i: number) => PAD.left + (plotW * i) / Math.max(1, dates.length - 1);
  const y = (pct: number) => PAD.top + ((high - pct) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom);
  const labels = spread(lines.map((l, i) => ({ name: l.name, y: y(pcts[i]!.at(-1)!) })));

  const move = (clientX: number) => {
    const rect = box.current!.getBoundingClientRect();
    const i = Math.round(((clientX - rect.left - PAD.left) / plotW) * (dates.length - 1));
    setActive(Math.min(dates.length - 1, Math.max(0, i)));
  };

  return (
    <figure>
      <figcaption className="legend">
        {lines.map((l) => (
          <span key={l.id}>
            <svg width="26" height="6" aria-hidden="true">
              <line x1="1" x2="25" y1="3" y2="3" {...STROKE[l.style]} />
            </svg>
            {l.name}
          </span>
        ))}
      </figcaption>
      <div
        className="chart"
        ref={box}
        onPointerMove={(e) => move(e.clientX)}
        onPointerDown={(e) => move(e.clientX)}
        onPointerLeave={() => setActive(null)}
      >
        <svg
          viewBox={`0 0 ${width} ${HEIGHT}`}
          role="img"
          aria-label={`주별 수익률. ${lines.map((l, i) => `${l.name} ${signedPct(pcts[i]!.at(-1)!)}`).join(", ")}`}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--ink)" : "var(--hair)"} />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end">
                {t > 0 ? "+" : t < 0 ? "−" : ""}
                {Math.abs(t)}%
              </text>
            </g>
          ))}
          <text x={PAD.left} y={HEIGHT - 6}>{shortDate(dates[0]!)}</text>
          <text x={width - PAD.right} y={HEIGHT - 6} textAnchor="end">{shortDate(dates.at(-1)!)}</text>
          {active !== null && (
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="var(--ink)" />
          )}
          {[...lines].reverse().map((l) => {
            const line = pcts[lines.indexOf(l)]!;
            return (
              <g key={l.id}>
                <polyline points={line.map((p, i) => `${x(i)},${y(p)}`).join(" ")} fill="none" strokeLinejoin="round" {...STROKE[l.style]} />
                <circle cx={x(active ?? line.length - 1)} cy={y(line[active ?? line.length - 1]!)} r="4.5" fill={STROKE[l.style].stroke} stroke="var(--paper)" strokeWidth="2" />
              </g>
            );
          })}
          {labels.map((l) => (
            <text key={l.name} className="end" x={width - PAD.right + 10} y={l.y + 4}>{l.name}</text>
          ))}
        </svg>
        {active !== null && (
          <div className="tip" style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}>
            {dayLabel(dates[active]!)}
            {lines.map((l) => (
              <div key={l.id}>
                {l.name} <span className="num">{won(l.values[active]!)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <details>
        <summary>주별 숫자로 보기</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>종가</th>
                {lines.map((l) => <th key={l.id} className="r">{l.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {dates.map((d, i) => (
                <tr key={d}>
                  <td>{dayLabel(d)}</td>
                  {lines.map((l) => <td key={l.id} className="r num">{won(l.values[i]!)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

function axis(min: number, max: number) {
  const span = Math.max(4, max - min);
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find((s) => span / s <= 5) ?? 5000;
  const low = Math.floor(min / step) * step;
  const high = Math.max(Math.ceil(max / step) * step, low + step);
  const ticks: number[] = [];
  for (let t = low; t <= high; t += step) ticks.push(t);
  return { ticks, low, high };
}

/** 끝 이름표가 겹치지 않게 최소 17px씩 띄운다 */
function spread(items: { name: string; y: number }[]) {
  const sorted = [...items].sort((a, b) => a.y - b.y);
  sorted.forEach((item, i) => {
    if (i > 0) item.y = Math.max(item.y, sorted[i - 1]!.y + 17);
  });
  const overflow = (sorted.at(-1)?.y ?? 0) - (HEIGHT - PAD.bottom);
  if (overflow > 0) sorted.forEach((item) => (item.y -= overflow));
  return sorted;
}

const shortDate = (d: string) => `${Number(d.slice(5, 7))}.${Number(d.slice(8))}`;
