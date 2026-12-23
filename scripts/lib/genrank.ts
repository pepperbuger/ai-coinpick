import { existsSync } from "node:fs";
import path from "node:path";
import type { SurfaceId } from "../../lib/types";
import { readJson, sleep, writeText } from "./util";

const BASE = "https://www.genrank.com/api/v2";

type Model = { model_id: string; name: string; provider: string };
type Entity = { id: string; slug: string | null; name: string; rank: number };
export type QuestionResults = {
  week_start: string | null;
  methodology_version: string | null;
  models: Model[];
  responses: { model_id: string; status: "ok" | "empty" | "failed"; entities: Entity[] }[];
};
export type Brand = { id: string; slug: string | null; name: string };
export type RawPick = { week: string; question: string; surface: SurfaceId; brands: Brand[] };

/**
 * 모델 버전은 바뀌므로 이름으로 AI 서비스를 알아본다. 한국 지수에서 빠진 곳은 "dropped".
 * 네이버 AI탭의 id는 naver-ai-mode, AI 브리핑은 naver-ai-overview라 네이버를 구글보다 먼저 가른다.
 */
function surfaceOf(m: Model): SurfaceId | "dropped" | null {
  const s = `${m.model_id} ${m.name}`.toLowerCase();
  if (/naver/.test(s)) {
    if (/briefing|ai-overview/.test(s)) return "naver-ai-briefing";
    if (/ai[ -]tab|ai-mode/.test(s)) return "naver-ai-tab";
    return null;
  }
  if (/google-ai-mode|copilot|^(meta|meta-llama|x-ai|perplexity|deepseek|z-ai|minimax)\//.test(s)) return "dropped";
  if (/google-ai-overview/.test(s)) return "google-ai-overview";
  if (/^openai\//.test(s)) return "chatgpt";
  if (/^anthropic\//.test(s)) return "claude";
  if (/^google\/gemini/.test(s)) return "gemini";
  return null;
}

/** 답변 원문은 버리고 AI 6곳이 부른 브랜드만 언급 순서대로 남긴다 */
export function extractPicks(
  question: string,
  body: QuestionResults,
): { picks: RawPick[]; unknownModels: string[] } {
  const surfaces = new Map(body.models.map((m) => [m.model_id, surfaceOf(m)]));
  const unknownModels = body.models.filter((m) => !surfaces.get(m.model_id)).map((m) => `${m.model_id} (${m.name})`);
  const bySurface = new Map<SurfaceId, Entity[]>();
  for (const r of body.responses) {
    const surface = surfaces.get(r.model_id);
    if (!surface || surface === "dropped" || r.status === "failed") continue;
    bySurface.set(surface, [...(bySurface.get(surface) ?? []), ...r.entities]);
  }
  const picks = [...bySurface].map(([surface, entities]) => {
    const unique = new Map<string, Brand>();
    for (const { id, slug, name } of [...entities].sort((a, b) => a.rank - b.rank)) {
      if (!unique.has(id)) unique.set(id, { id, slug, name });
    }
    return { week: body.week_start!, question, surface, brands: [...unique.values()] };
  });
  return { picks, unknownModels };
}

export function createGenrank(apiKey: string | undefined, cacheDir: string, today: string) {
  let gapMs = 2000;
  let calls = 0;

  async function call<T>(url: string): Promise<T | null> {
    if (!apiKey) {
      throw new Error("GENRANK_API_KEY가 없습니다. .env.example을 .env.local로 복사하고 키를 넣어 주세요.");
    }
    for (let attempt = 1; ; attempt++) {
      if (calls++ > 0) await sleep(gapMs);
      const res = await fetch(BASE + url, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(60_000),
      });
      // 키마다 분당 한도가 달라(10 또는 30) 헤더를 보고 간격을 맞춘다
      const perMinute = Number(res.headers.get("x-ratelimit-limit"));
      if (perMinute > 0) gapMs = Math.max(2000, Math.ceil(60_000 / perMinute) + 200);

      if (res.ok) return (await res.json()) as T;
      const err = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
      if (res.status === 404) return null;
      const retryable = (res.status === 429 && err.code !== "QUOTA_EXCEEDED") || res.status >= 500;
      if (!retryable || attempt === 4) {
        throw new Error(`GenRank ${url} 응답 ${res.status} ${err.code ?? ""} ${err.error ?? ""}`);
      }
      await sleep((Number(res.headers.get("retry-after")) || 10 * attempt) * 1000);
    }
  }

  const cacheFile = (name: string) => path.join(cacheDir, "genrank", `${name}.json`);

  async function cached<T>(name: string, url: string): Promise<T | null> {
    const file = cacheFile(name);
    const hit = await readJson<{ body: T | null }>(file);
    if (hit) return hit.body;
    const body = await call<T>(url);
    await writeText(file, JSON.stringify({ body }));
    return body;
  }

  return {
    callCount: () => calls,
    isCached: (slug: string, week: string) => existsSync(cacheFile(`${slug}/${week}`)),
    /** 측정이 끝나 보관된 주 목록(오래된 순). 새 주가 생기는지 봐야 해서 하루만 캐시 */
    async weeks(): Promise<{ week_start: string; methodology_version: string }[]> {
      const url = "/categories/digital-crypto/history?language=ko&weeks=104&top=1";
      const body = await cached<{ weeks: { week_start: string; methodology_version: string }[] }>(`weeks-${today}`, url);
      if (!body?.weeks.length) throw new Error("GenRank가 암호화폐 카테고리의 측정 주를 돌려주지 않았습니다.");
      return body.weeks;
    },
    /** 그 주에 측정하지 않은 질문이면 null */
    async results(slug: string, week: string): Promise<QuestionResults | null> {
      const body = await cached<QuestionResults>(
        `${slug}/${week}`,
        `/questions/${slug}/results?language=ko&week=${week}`,
      );
      return body?.week_start === week ? body : null;
    },
  };
}
