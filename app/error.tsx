"use client";

import { useEffect } from "react";
import { DataError } from "../components/states";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return <div className="lede"><DataError onRetry={retry} /></div>;
}
