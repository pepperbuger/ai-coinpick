"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseNotes, withNote, type Note } from "../lib/ledger";
import type { SitePayload } from "../lib/payload";

const KEY = "coinpick-ledger";
const CHANGED = "coinpick-ledger-changed";

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // 저장소를 막아 둔 브라우저
  }
}

function subscribe(onChange: () => void) {
  addEventListener(CHANGED, onChange);
  addEventListener("storage", onChange); // 다른 탭에서 적은 것도 바로 보인다
  return () => {
    removeEventListener(CHANGED, onChange);
    removeEventListener("storage", onChange);
  };
}

/** 장부는 이 기기에만 둔다. add와 remove는 저장에 성공했는지 돌려준다 */
export function useLedger({ weeks, names }: SitePayload) {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const known = useMemo(() => ({ weeks, tickers: new Set(Object.keys(names)) }), [weeks, names]);
  const notes = useMemo(() => parseNotes(raw, known), [raw, known]);

  const change = useCallback((edit: (notes: Note[]) => Note[]) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(edit(parseNotes(read(), known))));
    } catch {
      return false;
    }
    dispatchEvent(new Event(CHANGED));
    return true;
  }, [known]);

  return {
    notes,
    add: (...added: Note[]) => change((now) => added.reduceRight(withNote, now)),
    remove: (gone: Note) => change((now) => now.filter((n) => n.ticker !== gone.ticker || n.week !== gone.week)),
  };
}
