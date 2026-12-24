import { addDays } from "./dates";

/** GenRank 표기와 같은 주차. 일요일에 시작하는 주를 그다음 월요일의 ISO 주차로 부른다 */
export function weekLabel(week: string): string {
  const thursday = new Date(Date.parse(addDays(week, 1)) + 3 * 86_400_000);
  const year = thursday.getUTCFullYear();
  const number = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / (7 * 86_400_000)) + 1;
  return `${year}-${String(number).padStart(2, "0")}주`;
}

export const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;

export function signedPct(n: number, unit = "%"): string {
  const text = Math.abs(n).toFixed(2);
  if (Number(text) === 0) return `0.00${unit}`;
  return `${n > 0 ? "+" : "−"}${text}${unit}`;
}

export function signedWon(n: number): string {
  const rounded = Math.round(n);
  return rounded === 0 ? "0원" : `${rounded > 0 ? "+" : "−"}${Math.abs(rounded).toLocaleString("ko-KR")}원`;
}

export function dayLabel(date: string): string {
  const [, m, d] = date.split("-");
  return `${Number(m)}월 ${Number(d)}일`;
}

/** 상승 빨강, 하락 파랑. 화면에 0.00으로 보이면 색을 넣지 않는다 */
export const trend = (n: number): "up" | "down" | "flat" =>
  Math.abs(n) < 0.005 ? "flat" : n > 0 ? "up" : "down";

export const shortDate = (date: string) => `${Number(date.slice(5, 7))}.${Number(date.slice(8))}`;
