import marketsJson from "../data/markets.json";
import metaJson from "../data/meta.json";
import picksJson from "../data/picks.json";
import returnsJson from "../data/returns.json";
import { packCalls } from "./ledger";
import { packReturns, type SitePayload } from "./payload";
import { SCORED_QUESTIONS } from "./questions";
import { CONSENSUS_MIN } from "./score";
import type { SimState } from "./share";
import type { Pick, SurfaceId, WeeklyReturn } from "./types";

/** 빌드할 때만 읽는다. 브라우저에는 payload와 질문별 픽만 보낸다 */
const scored = new Set(SCORED_QUESTIONS.map((q) => q.slug));
export const picks = (picksJson as Pick[]).filter((p) => scored.has(p.question));
export const returns = returnsJson as WeeklyReturn[];
export const markets = marketsJson as Record<string, string>;
export const meta = metaJson;
export const weeks = [...new Set(picks.map((p) => p.week))].sort();
export const firstWeek = weeks[0]!;
export const lastWeek = weeks.at(-1)!;

export const coinName = (ticker: string) => markets[ticker] ?? ticker;
export const questionPicks = (slug: string) => picks.filter((p) => p.question === slug);

export type Mention = { week: string; question: string; surface: SurfaceId };
export type CoinProfile = { ticker: string; name: string; genrankSlug: string | null; mentions: Mention[] };

export const coins: CoinProfile[] = (() => {
  const byTicker = new Map<string, { mentions: Mention[]; slugs: Map<string, number> }>();
  for (const p of picks) {
    const seen = new Set<string>();
    for (const c of p.coins) {
      if (!c.ticker) continue;
      const entry = byTicker.get(c.ticker) ?? { mentions: [] as Mention[], slugs: new Map<string, number>() };
      if (c.genrankSlug) entry.slugs.set(c.genrankSlug, (entry.slugs.get(c.genrankSlug) ?? 0) + 1);
      if (!seen.has(c.ticker)) entry.mentions.push({ week: p.week, question: p.question, surface: p.surface });
      seen.add(c.ticker);
      byTicker.set(c.ticker, entry);
    }
  }
  return [...byTicker]
    .map(([ticker, { mentions, slugs }]) => ({
      ticker,
      name: coinName(ticker),
      // 같은 코인이 GenRank에 여러 이름으로 있으면 가장 많이 불린 쪽
      genrankSlug: [...slugs].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      mentions,
    }))
    .sort((a, b) => b.mentions.length - a.mentions.length);
})();

export const payload: SitePayload = {
  weeks,
  ...packReturns(returns),
  calls: packCalls(picks, weeks),
  names: markets,
  slugs: Object.fromEntries(coins.flatMap((c) => (c.genrankSlug ? [[c.ticker, c.genrankSlug]] : []))),
};

export const defaultState = (question = SCORED_QUESTIONS[0]!.slug): SimState => ({
  question,
  surface: "consensus",
  consensusMin: CONSENSUS_MIN,
  startWeek: firstWeek,
  amount: 1_000_000,
  rebalance: false,
  mine: [],
});
