"use client";

import { useEffect, useState } from "react";
import { addDays } from "../lib/dates";
import { dayLabel } from "../lib/format";

/** 월요일 갱신이 GenRank·업비트 오류로 하루 넘게 밀리면, 지금 보는 숫자가 지난주 것임을 알린다 */
export function Late({ lastWeek }: { lastWeek: string }) {
  const [late, setLate] = useState(false);
  useEffect(() => setLate(Date.now() > Date.parse(addDays(lastWeek, 9))), [lastWeek]);
  return late ? <LateNotice lastWeek={lastWeek} /> : null;
}

export function LateNotice({ lastWeek }: { lastWeek: string }) {
  return (
    <p className="late" role="status">
      이번 주 자료를 아직 받지 못했습니다. 아래 숫자는 {dayLabel(lastWeek)} 측정분까지이고, 자료가 들어오면 다시 채점합니다.
    </p>
  );
}
