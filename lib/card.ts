import { dayLabel, signedPct, trend, won } from "./format";

export type CardData = {
  /** "유망한 알트코인을 묻고 …" 조건 문장 */
  sentence: string;
  startDate: string;
  endDate: string;
  weekLabel: string;
  rows: { name: string; detail: string; value: number; returnPct: number }[];
  verdict: string | null;
  site: string;
};

const W = 1080;
const H = 1350;
const X = 72;
const COLOR = { up: "#c8102e", down: "#0b50c8", flat: "#111" };

/** 결과 카드를 1080×1350 PNG로 그린다 */
export async function drawCard(data: CardData): Promise<Blob> {
  const serif = (px: number) => `900 ${px}px "Noto Serif KR", serif`;
  const sans = (px: number, weight = 400) => `${weight} ${px}px "IBM Plex Sans KR", sans-serif`;
  const mono = (px: number) => `600 ${px}px "IBM Plex Mono", "IBM Plex Sans KR", monospace`;
  const text = JSON.stringify(data) + "AI 코인픽 성적표에 샀으면 종가 원출처과거 수익률 실험이며 투자 권유 아님시세 업비트";
  // 글꼴이 글자 묶음별로 나뉘어 있어 쓸 글자를 알려 주고 받는다. 못 받아도 기본 글꼴로 그린다
  await Promise.allSettled([serif(40), sans(40), sans(40, 600), mono(40)].map((f) => document.fonts.load(f, text)));

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("캔버스를 쓸 수 없음");
  const rule = (y: number, h: number) => c.fillRect(X, y, W - X * 2, h);
  const put = (s: string, x: number, y: number, font: string, color = "#111", align: CanvasTextAlign = "left") => {
    Object.assign(c, { font, fillStyle: color, textAlign: align });
    c.fillText(s, x, y);
  };

  c.fillStyle = "#fff";
  c.fillRect(0, 0, W, H);
  put("AI 코인픽 성적표", X, 122, serif(46));
  put(data.weekLabel, W - X, 122, mono(30), "#595959", "right");
  c.fillStyle = "#111";
  rule(150, 6);

  let y = 230;
  c.font = serif(46);
  for (const line of wrap(c, data.sentence, W - X * 2).slice(0, 4)) {
    put(line, X, y, serif(46));
    y += 63;
  }
  put(`${dayLabel(data.startDate)} → ${dayLabel(data.endDate)} 종가`, X, y, sans(30), "#595959");

  const rowH = data.rows.length > 2 ? 172 : 230;
  y = H - 210 - rowH * data.rows.length - (data.verdict ? 100 : 0);
  if (data.verdict) {
    put(data.verdict, X, y + 48, serif(50));
    y += 100;
  }
  for (const row of data.rows) {
    c.fillStyle = "#111";
    rule(y, 2);
    put(row.name, X, y + 56, sans(36, 600));
    put(fit(c, row.detail, 560, sans(28)), W - X, y + 54, sans(28), "#595959", "right");
    put(won(row.value), X, y + 138, mono(row.value >= 1e8 ? 56 : 76));
    put(signedPct(row.returnPct), W - X, y + 138, mono(48), COLOR[trend(row.returnPct)], "right");
    y += rowH;
  }

  c.fillStyle = "#111";
  rule(H - 180, 6);
  put("출처: GenRank.com · 시세: 업비트", X, H - 122, sans(30, 600));
  put(data.site, W - X, H - 122, sans(28), "#595959", "right");
  put("과거 수익률 실험이며 투자 권유 아님", X, H - 74, sans(28), "#595959");

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG 변환 실패"))), "image/png"),
  );
}

function wrap(c: CanvasRenderingContext2D, s: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of s.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

function fit(c: CanvasRenderingContext2D, s: string, max: number, font: string): string {
  c.font = font;
  if (c.measureText(s).width <= max) return s;
  let cut = s;
  while (cut && c.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut}…`;
}
