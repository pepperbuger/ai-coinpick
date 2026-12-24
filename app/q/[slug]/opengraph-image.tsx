import { defaultState, picks, returns } from "../../../lib/data";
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
    note: r.status === "ok" ? `AI 3곳 이상이 부른 코인, ${r.weeksHeld}주 성적` : "",
    pct: r.status === "ok" ? r.returnPct : null,
  });
}
