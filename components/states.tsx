import type { ReactNode } from "react";
import { dayLabel } from "../lib/format";
import type { SkippedCoin } from "../lib/score";

/** 고른 조건으로 살 수 있는 코인이 하나도 없을 때 */
export function EmptyResult({ skipped, onReset }: { skipped: SkippedCoin[]; onReset: () => void }) {
  return (
    <div className="state" role="status">
      <h3>이 조건으로는 살 코인이 없습니다</h3>
      <p>
        {skipped.length > 0
          ? "AI가 부른 코인이 있지만 그 주 업비트 원화마켓에서 살 수 없었습니다."
          : "그 주에 이만큼 많은 AI가 같이 부른 코인이 없었습니다. AI가 답을 비워 둔 주도 있습니다."}
      </p>
      <SkippedList skipped={skipped} />
      <div className="actions">
        <button className="btn main" onClick={onReset}>3곳 이상이 부른 코인으로 보기</button>
      </div>
    </div>
  );
}

/** 이번 주에 산 경우: 아직 한 주가 안 지나 성적이 없다 */
export function PendingResult({ scoredOn, coins }: { scoredOn: string; coins: ReactNode }) {
  return (
    <div className="state" role="status">
      <h3>아직 성적이 없습니다</h3>
      <p>이번 주에 부른 코인이라 {dayLabel(scoredOn)} 종가가 나와야 채점합니다. 그다음 월요일 오전에 첫 성적이 올라옵니다.</p>
      <p>{coins}</p>
    </div>
  );
}

export function LoadingResult({ slow = false }: { slow?: boolean }) {
  return (
    <div className="state" role="status" aria-busy="true">
      <h3>{slow ? "평소보다 오래 걸립니다" : "불러오는 중"}</h3>
      <p>{slow ? "연결이 느린 것 같습니다. 조금만 더 기다려 주세요." : "이 질문에 AI가 부른 코인을 가져오고 있습니다."}</p>
      <div className="wait" />
    </div>
  );
}

export function DataError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="state" role="alert">
      <h3>데이터를 가져오지 못했습니다</h3>
      <p>인터넷 연결을 확인하고 다시 시도해 주세요. 고른 조건은 그대로 남아 있습니다.</p>
      <div className="actions">
        <button className="btn main" onClick={onRetry}>다시 시도</button>
      </div>
    </div>
  );
}

export function SkippedList({ skipped }: { skipped: SkippedCoin[] }) {
  if (skipped.length === 0) return null;
  const names = (reason: SkippedCoin["reason"]) =>
    skipped.filter((s) => s.reason === reason).map((s) => s.name).join(", ");
  const [missing, unpriced] = [names("not-on-upbit"), names("no-price")];
  return (
    <p className="source">
      계산에서 뺀 코인 {skipped.length}개.
      {missing && ` 업비트 원화마켓에 없음: ${missing}.`}
      {unpriced && ` 그 주에는 업비트 시세가 없음: ${unpriced}.`}
    </p>
  );
}
