import { coins, returns } from "../../../lib/data";
import { dayLabel } from "../../../lib/format";
import { ogImage, ogSize } from "../../../lib/og";
import { scoreCoins } from "../../../lib/score";

export const alt = "코인별 AI가 부른 기록과 수익률";
export const size = ogSize;
export const contentType = "image/png";
export const generateStaticParams = () => coins.map(({ ticker }) => ({ ticker }));

export default async function Image({ params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = await params;
  const coin = coins.find((c) => c.ticker === ticker);
  const since = coin?.mentions[0]?.week;
  const r = coin && since ? scoreCoins([{ ...coin }], { startWeek: since, amount: 1_000_000 }, returns) : null;
  return ogImage({
    title: `${coin?.name ?? ticker}, AI가 부른 뒤 어떻게 됐나`,
    note: since ? `${dayLabel(since)}에 처음 불렀을 때 샀다면` : "",
    pct: r?.status === "ok" && r.weeksHeld > 0 ? r.returnPct : null,
  });
}
