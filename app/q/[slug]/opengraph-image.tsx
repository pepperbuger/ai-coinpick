import { defaultState, firstWeek, picks, returns } from "../../../lib/data";
import { dayLabel } from "../../../lib/format";
import { ogImage, ogSize } from "../../../lib/og";
import { SCORED_QUESTIONS, questionOf } from "../../../lib/questions";
import { score } from "../../../lib/score";

export const alt = "질문별 AI 코인픽 성적";
export const size = ogSize;
export const contentType = "image/png";
export const generateStaticParams = () => SCORED_QUESTIONS.map(({ slug }) => ({ slug }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = score(defaultState(slug), { picks, returns });
  return ogImage({
    title: `“${questionOf(slug)?.text ?? ""}”`,
    note: `AI 3곳 이상이 같이 부른 코인을 ${dayLabel(firstWeek)}에 샀다면`,
    pct: r.status === "ok" ? r.returnPct : null,
  });
}
