"use client";

import { useCallback, useEffect, useState } from "react";
import type { QuestionPicks } from "../lib/payload";
import type { Pick } from "../lib/types";

const SLOW_MS = 2500;
const TIMEOUT_MS = 15_000;
const loaded = new Map<string, Pick[]>();

export type PicksState = { status: "ready"; picks: Pick[] } | { status: "loading" | "slow" | "error" };

/** 첫 질문의 픽은 HTML에 들어 있고, 다른 질문은 고를 때 정적 파일로 받는다 */
export function usePicks(question: string, initial: QuestionPicks): PicksState & { retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; state: PicksState } | null>(null);
  const key = `${question}#${attempt}`;
  const ready = question === initial.question ? initial.picks : loaded.get(question);

  useEffect(() => {
    if (ready) return;
    const abort = new AbortController();
    const slow = setTimeout(() => setResult({ key, state: { status: "slow" } }), SLOW_MS);
    const timeout = setTimeout(() => abort.abort("timeout"), TIMEOUT_MS);
    fetch(`/picks/${question}`, { signal: abort.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`응답 ${res.status}`);
        const body = (await res.json()) as QuestionPicks;
        if (!Array.isArray(body.picks)) throw new Error("형식이 다른 데이터");
        loaded.set(question, body.picks);
        setResult({ key, state: { status: "ready", picks: body.picks } });
      })
      .catch(() => {
        if (abort.signal.reason !== "unmount") setResult({ key, state: { status: "error" } });
      })
      .finally(() => {
        clearTimeout(slow);
        clearTimeout(timeout);
      });
    return () => {
      clearTimeout(slow);
      clearTimeout(timeout);
      abort.abort("unmount");
    };
  }, [key, question, ready]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  if (ready) return { status: "ready", picks: ready, retry };
  return { ...(result?.key === key ? result.state : { status: "loading" as const }), retry };
}
