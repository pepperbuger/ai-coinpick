import type { SurfaceId } from "./types";

export const SURFACES: { id: SurfaceId; name: string }[] = [
  { id: "chatgpt", name: "ChatGPT" },
  { id: "claude", name: "Claude" },
  { id: "gemini", name: "Gemini" },
  { id: "google-ai-overview", name: "구글 AI 개요" },
  { id: "naver-ai-briefing", name: "네이버 AI 브리핑" },
  { id: "naver-ai-tab", name: "네이버 AI탭" },
];

export const surfaceName = (id: SurfaceId) => SURFACES.find((s) => s.id === id)!.name;
