import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { lastWeek } from "./data";
import { signedPct, trend, weekLabel } from "./format";
import { SITE_NAME } from "./site";

export const ogSize = { width: 1200, height: 630 };

const font = (pkg: string, file: string) =>
  readFile(path.join(process.cwd(), "node_modules/@fontsource", pkg, "files", `${file}.woff`));

const fonts = Promise.all([
  font("noto-serif-kr", "noto-serif-kr-korean-900-normal"),
  font("noto-serif-kr", "noto-serif-kr-latin-900-normal"),
  font("ibm-plex-mono", "ibm-plex-mono-latin-600-normal"),
]);

const COLOR = { up: "#c8102e", down: "#0b50c8", flat: "#111" };

/** 공유 미리보기 이미지. 빌드할 때 만든다 */
export async function ogImage({ title, note, pct }: { title: string; note: string; pct: number | null }) {
  const [korean, latin, mono] = await fonts;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#fff", color: "#111", padding: "52px 64px", fontFamily: "Serif, Serif Korean" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, borderBottom: "6px solid #111", paddingBottom: 18 }}>
          <span>{SITE_NAME}</span>
          <span>{weekLabel(lastWeek)}</span>
        </div>
        <div style={{ display: "flex", fontSize: 62, lineHeight: 1.3, marginTop: 34, wordBreak: "keep-all" }}>{title}</div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginTop: "auto" }}>
          <span style={{ fontSize: 30, maxWidth: 520, lineHeight: 1.45, wordBreak: "keep-all" }}>{note}</span>
          {pct !== null && (
            <span style={{ fontFamily: "Mono", fontSize: 118, lineHeight: 1, letterSpacing: "-0.06em", color: COLOR[trend(pct)] }}>
              {signedPct(pct).replace("−", "-")}
            </span>
          )}
        </div>
        <div style={{ display: "flex", fontSize: 26, borderTop: "2px solid #111", marginTop: 30, paddingTop: 16 }}>출처: GenRank.com, 업비트</div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Serif", data: latin, weight: 900 },
        { name: "Serif Korean", data: korean, weight: 900 },
        { name: "Mono", data: mono, weight: 600 },
      ],
    },
  );
}
