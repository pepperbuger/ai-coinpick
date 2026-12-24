"use client";

import type { ReactNode } from "react";
import { STORAGE_BLOCKED } from "../lib/copy";
import { LateNotice } from "./Late";
import { DataError, EmptyResult, LoadingResult, PendingResult } from "./states";

const noop = () => {};

/** 문제가 생겼을 때 실제로 뜨는 안내를 같은 컴포넌트로 미리 보여 준다. 견본이라 눌리지 않는다 */
export function NoticeSamples({ lastWeek, scoredOn }: { lastWeek: string; scoredOn: string }) {
  const samples: [when: string, notice: ReactNode][] = [
    ["응답이 2.5초 넘게 늦을 때", <LoadingResult slow />],
    ["연결이 끊기거나 15초가 지났을 때, 받은 자료가 깨졌을 때", <DataError onRetry={noop} />],
    ["조건에 맞는 코인이 없을 때", <EmptyResult skipped={[]} onReset={noop} />],
    ["GenRank나 업비트 오류로 월요일 갱신이 하루 넘게 밀릴 때", <LateNotice lastWeek={lastWeek} />],
    ["아직 한 주가 지나지 않았을 때", <PendingResult scoredOn={scoredOn} coins="이더리움, 솔라나" />],
    ["브라우저가 저장을 막아 장부에 적지 못할 때", <p className="late">{STORAGE_BLOCKED}</p>],
  ];
  return (
    <div className="samples">
      {samples.map(([when, notice]) => (
        <figure key={when}>
          <figcaption>{when}</figcaption>
          <div inert>{notice}</div>
        </figure>
      ))}
    </div>
  );
}
