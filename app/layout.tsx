import "@fontsource/noto-serif-kr/900.css";
import "@fontsource/ibm-plex-sans-kr/400.css";
import "@fontsource/ibm-plex-sans-kr/600.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Late } from "../components/Late";
import { lastWeek, meta } from "../lib/data";
import { dayLabel, weekLabel } from "../lib/format";
import { SCORED_QUESTIONS } from "../lib/questions";
import { SITE_NAME, SITE_URL, genrankHome } from "../lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: AI가 유망하다는 코인, 사기 전에 꾹 참아 보세요`, template: `%s | ${SITE_NAME}` },
  description:
    "꾹 누르면 참는 것, 손을 떼면 산 것. AI 6곳이 부른 코인의 지난 8주를 업비트 실제 종가로 채점해 안 산 영수증을 뽑아 줍니다. 이번 주를 장부에 적으면 다음 월요일에 지킨 돈을 알려 줍니다.",
  openGraph: { type: "website", locale: "ko_KR", siteName: SITE_NAME },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="masthead">
          <div className="wrap">
            <div className="masthead-top">
              <Link className="masthead-name" href="/">{SITE_NAME}</Link>
              <span className="small mute">{weekLabel(lastWeek)} 측정<span className="wide-only">분까지, 매주 월요일 갱신</span></span>
            </div>
            <nav aria-label="질문별 성적">
              {SCORED_QUESTIONS.map((q) => <Link key={q.slug} href={`/q/${q.slug}`}>{q.label}</Link>)}
              <Link href="/about">채점 방법</Link>
            </nav>
          </div>
        </header>
        <main className="wrap"><Late lastWeek={lastWeek} />{children}</main>
        <footer>
          <div className="wrap">
            <p><strong>출처: <a href={genrankHome}>GenRank.com</a></strong> · 시세: <a href="https://upbit.com">업비트</a></p>
            <p>과거 수익률 실험이며 투자 권유 아님. AI가 많이 불렀다고 오른 것은 아닙니다.</p>
            <p className="mute">
              GenRank {weekLabel(lastWeek)}({dayLabel(lastWeek)}) 측정 · 업비트 {dayLabel(meta.pricedThrough)} 종가까지 반영
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
