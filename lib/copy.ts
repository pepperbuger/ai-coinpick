import { dayLabel, signedPct } from "./format";

export const MIN_WEEKS_NOTE = (weeks: number) => `${weeks}주짜리 실험이고 매주 한 주씩 늘어납니다.`;

export const STORAGE_BLOCKED = "이 브라우저에서는 저장이 막혀 있어 적지 못했습니다";

type CoinSummary = { name: string; since: string; mentions: number; weeks: string[]; returnPct: number | null };

/** 코인 페이지의 검색 설명 */
export function coinDescription({ name, since, mentions, weeks, returnPct }: CoinSummary): string {
  const counted = weeks.filter((w) => w >= since).length;
  const result = returnPct === null ? "" : ` 그때 샀다면 ${signedPct(returnPct)}.`;
  return `${name}, ${dayLabel(since)}에 처음 나온 뒤 ${counted}주 동안 AI 답변에 ${mentions}회 나왔습니다.${result} GenRank 측정, 업비트 종가 기준.`;
}
