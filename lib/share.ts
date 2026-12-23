import { SCORED_QUESTIONS } from "./questions";
import { SURFACES } from "./surfaces";
import type { SurfaceId } from "./types";

export const MAX_MINE = 3;
export const MIN_AMOUNT = 10_000;
export const MAX_AMOUNT = 10_000_000_000;
export const CONSENSUS_CHOICES = [2, 3, 4, 5, 6];

export type SimState = {
  question: string;
  surface: SurfaceId | "consensus";
  consensusMin: number;
  startWeek: string;
  amount: number;
  rebalance: boolean;
  mine: string[];
};

export function encodeState(s: SimState): string {
  const params = new URLSearchParams({
    q: s.question,
    ai: s.surface === "consensus" ? `${s.consensusMin}plus` : s.surface,
    week: s.startWeek,
    won: String(s.amount),
    mode: s.rebalance ? "switch" : "hold",
  });
  if (s.mine.length > 0) params.set("me", s.mine.join(","));
  return params.toString();
}

/** 링크는 누구나 고칠 수 있으므로 아는 값만 받고 나머지는 기본값으로 둔다 */
export function decodeState(
  query: string,
  fallback: SimState,
  valid: { weeks: string[]; tickers: Set<string> },
): SimState {
  const params = new URLSearchParams(query);
  const state = { ...fallback };

  const question = params.get("q");
  if (SCORED_QUESTIONS.some((q) => q.slug === question)) state.question = question!;

  const ai = params.get("ai") ?? "";
  const surface = SURFACES.find((s) => s.id === ai);
  const min = CONSENSUS_CHOICES.find((n) => ai === `${n}plus`);
  if (surface) state.surface = surface.id;
  else if (min) Object.assign(state, { surface: "consensus", consensusMin: min });

  const week = params.get("week") ?? "";
  if (valid.weeks.includes(week)) state.startWeek = week;

  const amount = Number(params.get("won"));
  if (amount > 0) state.amount = clampAmount(amount);

  const mode = params.get("mode");
  if (mode === "switch" || mode === "hold") state.rebalance = mode === "switch";

  const mine = [...new Set((params.get("me") ?? "").split(","))].filter((t) => valid.tickers.has(t));
  if (mine.length > 0) state.mine = mine.slice(0, MAX_MINE);
  return state;
}

export const clampAmount = (n: number) => Math.min(MAX_AMOUNT, Math.max(MIN_AMOUNT, Math.round(n)));
