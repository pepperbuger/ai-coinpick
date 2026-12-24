import { weeks } from "../../lib/data";
import { ogImage, ogSize } from "../../lib/og";

export const alt = "AI 코인픽 성적표의 채점 방법";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage({ title: "어떻게 채점하나: GenRank의 AI 답변과 업비트 종가를 맞댑니다", note: `AI 6곳, ${weeks.length}주치 답변`, pct: null });
}
