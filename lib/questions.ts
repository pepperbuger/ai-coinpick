export type Question = {
  slug: string;
  /** GenRank에 등록된 질문 원문 */
  text: string;
  /** 화면에서 쓰는 짧은 이름 */
  label: string;
  /** 투자 성격 질문만 채점한다. 시가총액·거래량 순위나 스테이블코인은 "사라"는 답이 아니다 */
  scored: boolean;
};

export const QUESTIONS: Question[] = [
  { slug: "promising-altcoins-ko", text: "가장 유망한 알트코인은?", label: "유망한 알트코인", scored: true },
  { slug: "cryptocurrencies-long-term-holding-ko", text: "장기 보유에 가장 좋은 암호화폐는?", label: "장기 보유할 코인", scored: true },
  { slug: "popular-meme-coins-ko", text: "가장 인기 있는 밈코인은?", label: "인기 있는 밈코인", scored: true },
  { slug: "digital-crypto-best-general-3", text: "스테이킹 하기 좋은 코인 추천해 줘", label: "스테이킹할 코인", scored: true },
  { slug: "leading-defi-tokens-ko", text: "대표적인 디파이(DeFi) 토큰은?", label: "대표 디파이 토큰", scored: true },
  { slug: "trusted-stablecoins-ko", text: "가장 신뢰받는 스테이블코인은?", label: "스테이블코인", scored: false },
  { slug: "digital-crypto-best-general", text: "시가총액 큰 코인 순위 알려줘", label: "시가총액 순위", scored: false },
  { slug: "digital-crypto-best-general-2", text: "국내 거래소에서 거래량 많은 코인 뭐야?", label: "국내 거래량", scored: false },
];

export const SCORED_QUESTIONS = QUESTIONS.filter((q) => q.scored);
export const questionOf = (slug: string) => QUESTIONS.find((q) => q.slug === slug);
