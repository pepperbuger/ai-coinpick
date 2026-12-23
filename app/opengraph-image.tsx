import { defaultState, firstWeek, picks, returns } from "../lib/data";
import { dayLabel, signedPct } from "../lib/format";
import { ogImage, ogSize } from "../lib/og";
import { score } from "../lib/score";

export const alt = "AI 6곳이 유망하다던 코인을 그때 샀으면 지금 몇 %인지 보여 주는 성적표";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  const r = score(defaultState(), { picks, returns });
  return ogImage({
    title: `AI 6곳이 유망하다던 코인, ${dayLabel(firstWeek)}에 샀으면 지금 얼마일까`,
    note: r.status === "ok" ? `비트코인만 샀으면 ${signedPct(r.bitcoin.returnPct).replace("−", "-")}` : "",
    pct: r.status === "ok" ? r.returnPct : null,
  });
}
