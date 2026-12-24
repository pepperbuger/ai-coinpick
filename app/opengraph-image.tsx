import { defaultState, picks, returns } from "../lib/data";
import { ogImage, ogSize } from "../lib/og";
import { score } from "../lib/score";

export const alt = "AI가 유망하다는 코인, 사기 전에 꾹 참아 보는 성적표";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  const r = score(defaultState(), { picks, returns });
  return ogImage({
    title: "AI가 유망하다는 코인, 사기 전에 꾹 참아 보세요",
    note: r.status === "ok" ? `AI 3곳 이상이 부른 알트코인, ${r.weeksHeld}주 성적` : "",
    pct: r.status === "ok" ? r.returnPct : null,
  });
}
