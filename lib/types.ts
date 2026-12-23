/** 주(week)는 모두 GenRank 측정 주의 시작 일요일(KST), YYYY-MM-DD */
export type SurfaceId =
  | "chatgpt"
  | "claude"
  | "gemini"
  | "google-ai-overview"
  | "naver-ai-briefing"
  | "naver-ai-tab";

export type PickCoin = {
  name: string;
  genrankSlug: string | null;
  /** 업비트 원화마켓 티커. 업비트에 없으면 null */
  ticker: string | null;
};

export type Pick = {
  week: string;
  question: string;
  surface: SurfaceId;
  /** 답변에 나온 순서 */
  coins: PickCoin[];
};

export type WeeklyReturn = {
  ticker: string;
  week: string;
  /** week 일요일 종가 → 다음 주 일요일 종가 */
  weeklyReturnPct: number;
};
