import { questionPicks } from "../../../lib/data";
import { SCORED_QUESTIONS } from "../../../lib/questions";

/** 질문별 픽을 빌드할 때 정적 JSON으로 만든다. 실행 중 외부 API 호출은 없다 */
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => SCORED_QUESTIONS.map(({ slug }) => ({ slug }));

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return Response.json({ question: slug, picks: questionPicks(slug) });
}
