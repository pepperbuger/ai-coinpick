/**
 * GenRank AI 답변의 코인 픽 + 업비트 주봉 → data/*.json
 * 실행: npx tsx scripts/fetch.ts
 * 원문 답변과 시세 원본은 .cache/(gitignore)에만 남고, data/에는 계산 결과만 쓴다.
 */
import path from "node:path";
import { QUESTIONS } from "../lib/questions";
import type { Pick, WeeklyReturn } from "../lib/types";
import { createMatcher, type Match, type UpbitMarket } from "./lib/coins";
import { createGenrank, extractPicks, type Brand, type RawPick } from "./lib/genrank";
import { createUpbit, weeklyReturns } from "./lib/upbit";
import { addDays, readJson, writeText } from "./lib/util";

type CoinMap = Record<string, Match & { genrankId: string; genrankSlug: string | null }>;

const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE = path.join(ROOT, ".cache");
const dataFile = (name: string) => path.join(ROOT, "data", name);

const warn = (message: string) => console.warn(process.env.GITHUB_ACTIONS ? `::warning::${message}` : `주의: ${message}`);

/** 한 줄에 한 항목씩 써서 매주 커밋의 변경분을 읽을 수 있게 한다 */
const rows = (items: unknown[]) => `[\n${items.map((i) => JSON.stringify(i)).join(",\n")}\n]\n`;

async function main() {
  try {
    process.loadEnvFile(path.join(ROOT, ".env.local"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e; // GitHub Actions에는 파일이 없고 환경변수로 들어온다
  }

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const genrank = createGenrank(process.env.GENRANK_API_KEY, CACHE, today);
  const upbit = createUpbit(CACHE, now);

  const savedPicks = (await readJson<Pick[]>(dataFile("picks.json"))) ?? [];
  const savedMap = (await readJson<CoinMap>(dataFile("coin-map.json"))) ?? {};
  const savedMarkets = (await readJson<Record<string, string>>(dataFile("markets.json"))) ?? {};
  const savedReturns = (await readJson<WeeklyReturn[]>(dataFile("returns.json"))) ?? [];

  // 1. GenRank: 질문 × 주
  const editions = await genrank.weeks();

  const raw: RawPick[] = [];
  const unknown = new Set<string>();
  for (const { slug: question } of QUESTIONS) {
    for (const { week_start: week } of editions) {
      const saved = savedPicks.filter((p) => p.question === question && p.week === week);
      // 이미 끝난 주는 바뀌지 않으므로 저장된 픽을 쓴다(.cache가 없는 GitHub Actions용)
      if (saved.length > 0 && !genrank.isCached(question, week)) {
        raw.push(...saved.map((p) => fromSaved(p, savedMap)));
        continue;
      }
      const body = await genrank.results(question, week);
      if (!body) {
        console.log(`  측정 기록 없음: ${question} ${week}`);
        continue;
      }
      const { picks, unknownModels } = extractPicks(question, body);
      raw.push(...picks);
      unknownModels.forEach((m) => unknown.add(m));
    }
  }
  if (raw.length === 0) throw new Error("GenRank에서 받은 픽이 하나도 없습니다.");
  // 이 질문들을 아직 묻지 않던 주는 뺀다
  const weeks = editions.filter((w) => raw.some((p) => p.week === w.week_start));
  const lastWeek = weeks.at(-1)!.week_start;
  console.log(`픽이 있는 주 ${weeks.length}개: ${weeks[0]!.week_start} ~ ${lastWeek}`);

  if (unknown.size > 0) warn(`처음 보는 AI 서비스라 빠짐: ${[...unknown].join(", ")}`);
  for (const { week_start: week } of weeks) {
    const count = new Set(raw.filter((p) => p.week === week).map((p) => p.surface)).size;
    if (count !== 6) warn(`${week} 주는 AI 6곳 중 ${count}곳만 답변이 있음`);
  }

  // 2. 업비트: 이름 매칭과 주봉. 해외 서버에서 막히면 기존 시세를 두고 픽만 갱신한다
  let match: (name: string) => Match;
  let markets = savedMarkets;
  let listedTickers: string[] = [];
  let pricesFailed: string | null = null;
  try {
    const listed = (await upbit.markets()).filter((m) => m.market.startsWith("KRW-"));
    markets = Object.fromEntries(listed.map((m) => [m.market.slice(4), m.korean_name]));
    // 상장폐지된 코인을 지우면 과거 성적이 좋아 보이게 바뀌므로 이름과 수익률을 남긴다
    const delisted: UpbitMarket[] = Object.entries(savedMarkets)
      .filter(([ticker]) => !(ticker in markets))
      .map(([ticker, name]) => ({ market: `KRW-${ticker}`, korean_name: name, english_name: name }));
    listedTickers = Object.keys(markets).sort();
    markets = { ...Object.fromEntries(delisted.map((m) => [m.market.slice(4), m.korean_name])), ...markets };
    match = createMatcher([...listed, ...delisted]);
  } catch (e) {
    if (savedReturns.length === 0) throw e;
    pricesFailed = (e as Error).message;
    match = (name) => savedMap[name] ?? { ticker: null, how: "none" };
  }

  // 코인이 아닌 브랜드는 picks.json에 없어서, 저장된 픽으로 다시 만들 때 사라지지 않게 이어받는다
  const coinMap: CoinMap = Object.fromEntries(Object.entries(savedMap).filter(([n]) => match(n).how === "not-a-coin"));
  for (const b of raw.flatMap((p) => p.brands)) {
    coinMap[b.name] = { ...match(b.name), genrankId: b.id, genrankSlug: b.slug };
  }
  const isCoin = (b: Brand) => coinMap[b.name]!.how !== "not-a-coin";

  const questionOrder = QUESTIONS.map((q) => q.slug);
  const picks: Pick[] = raw
    .map((p) => ({
      week: p.week,
      question: p.question,
      surface: p.surface,
      coins: p.brands
        .filter(isCoin)
        .map((b) => ({ name: b.name, genrankSlug: b.slug, ticker: coinMap[b.name]!.ticker })),
    }))
    .sort(
      (a, b) =>
        a.week.localeCompare(b.week) ||
        questionOrder.indexOf(a.question) - questionOrder.indexOf(b.question) ||
        a.surface.localeCompare(b.surface),
    );

  let returns = savedReturns;
  if (!pricesFailed) {
    const firstWeek = weeks[0]!.week_start;
    const weeksElapsed = Math.ceil((now.getTime() - Date.parse(firstWeek)) / (7 * 86_400_000));
    const count = Math.min(200, Math.max(20, weeksElapsed + 3));
    try {
      const fresh = savedReturns.filter((r) => !listedTickers.includes(r.ticker));
      for (const t of listedTickers) fresh.push(...weeklyReturns(t, await upbit.weeklyCandles(t, count), firstWeek, now));
      returns = fresh;
    } catch (e) {
      if (savedReturns.length === 0) throw e;
      pricesFailed = (e as Error).message;
    }
  }
  if (pricesFailed) warn(`업비트 시세를 못 받아 기존 수익률을 그대로 둠 (${pricesFailed})`);

  // 3. 저장
  const entries = Object.entries(coinMap);
  const unmapped = entries.filter(([, c]) => c.how === "none").map(([name]) => name);
  const notOnUpbit = new Set(entries.flatMap(([, c]) => (c.how === "not-on-upbit" ? c.symbol! : [])));
  const lastReturnWeek = returns.map((r) => r.week).sort().at(-1);
  const meta = {
    source: "GenRank.com",
    lastWeek,
    updatedAt: now.toISOString(),
    /** 수익률이 계산된 마지막 일요일 */
    pricedThrough: lastReturnWeek ? addDays(lastReturnWeek, 7) : null,
    notOnUpbitCount: notOnUpbit.size + unmapped.length,
    weeks: weeks.map((w) => ({ week: w.week_start, methodologyVersion: w.methodology_version })),
  };
  const sortedMap = entries.sort(([a], [b]) => a.localeCompare(b, "ko"));
  await writeText(dataFile("picks.json"), rows(picks));
  await writeText(dataFile("returns.json"), rows(returns));
  await writeText(
    dataFile("coin-map.json"),
    `{\n${sortedMap.map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`,
  );
  await writeText(dataFile("markets.json"), `${JSON.stringify(markets, Object.keys(markets).sort(), 0).replaceAll('","', '",\n"')}\n`);
  await writeText(dataFile("meta.json"), `${JSON.stringify(meta, null, 2)}\n`);

  console.log(`\nGenRank 호출 ${genrank.callCount()}회, 픽 ${picks.length}줄, 수익률 ${returns.length}줄`);
  console.log(`코인이 아니라서 뺀 브랜드: ${sortedMap.filter(([, c]) => c.how === "not-a-coin").map(([n]) => n).join(", ") || "없음"}`);
  console.log(`업비트 원화마켓에 없는 코인 ${notOnUpbit.size}개: ${[...notOnUpbit].sort().join(", ")}`);
  console.log(`\n매핑 실패 ${unmapped.length}개 (어떤 코인인지 확인 필요, scripts/lib/coins.ts의 수동 표에 추가):`);
  const mentions = (name: string) => raw.filter((p) => p.brands.some((b) => b.name === name)).length;
  for (const name of unmapped.sort((a, b) => mentions(b) - mentions(a))) console.log(`  ${name} (${mentions(name)}회)`);
}

function fromSaved(p: Pick, map: CoinMap): RawPick {
  const brands = p.coins.map((c) => ({ id: map[c.name]?.genrankId ?? "", slug: c.genrankSlug, name: c.name }));
  return { week: p.week, question: p.question, surface: p.surface, brands };
}

main().catch((e: Error) => {
  console.error(`실패: ${e.message}`);
  process.exitCode = 1;
});
