import { trend } from "./format";
import { rowText, type Receipt } from "./hold";

const W = 1080;
const X = 150;
const R = W - X;
const COLOR = { up: "#c8102e", down: "#0b50c8", flat: "#111" };

/** 영수증을 폭 1080 PNG로 그린다. 높이는 줄 수에 맞춘다 */
export async function drawReceipt(r: Receipt, info: { name: string; measured: string; site: string }): Promise<Blob> {
  const serif = (px: number) => `900 ${px}px "Noto Serif KR", serif`;
  const sans = (px: number, weight = 400) => `${weight} ${px}px "IBM Plex Sans KR", sans-serif`;
  const mono = (px: number) => `600 ${px}px "IBM Plex Mono", "IBM Plex Sans KR", monospace`;
  const text = `${JSON.stringify(r)}${JSON.stringify(info)}AI 곳이 부름 코인픽 성적표 출처 측정 시세 업비트 종가 과거 수익률 실험이며 투자 권유 아님`;
  await Promise.allSettled([serif(60), sans(34), sans(34, 600), mono(34)].map((f) => document.fonts.load(f, text)));

  const height = 830 + r.rows.length * 58 + r.totals.length * 62;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("캔버스를 쓸 수 없음");
  const put = (s: string, x: number, y: number, font: string, color = "#111", align: CanvasTextAlign = "left") => {
    Object.assign(c, { font, fillStyle: color, textAlign: align });
    c.fillText(s, x, y);
  };
  const dash = (y: number) => {
    c.save();
    c.setLineDash([12, 9]);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(X, y);
    c.lineTo(R, y);
    c.stroke();
    c.restore();
  };

  // 검은 바탕 위에 위아래가 톱니로 뜯긴 흰 종이
  c.fillStyle = "#111";
  c.fillRect(0, 0, W, height);
  const [left, right, top, bottom, tooth] = [90, W - 90, 70, height - 70, 18];
  c.fillStyle = "#fff";
  c.beginPath();
  for (let x = left, i = 0; x <= right; x += tooth, i++) c.lineTo(x, top + (i % 2) * tooth);
  for (let x = right, i = 0; x >= left; x -= tooth, i++) c.lineTo(x, bottom - (i % 2) * tooth);
  c.fill();

  let y = 190;
  put(r.title, W / 2, y, serif(72), "#111", "center");
  y += 56;
  put("AI 코인픽 성적표", W / 2, y, sans(30), "#595959", "center");
  y += 40;
  dash(y);
  y += 62;
  put(`${info.name} ${r.ticker}`, X, y, sans(40, 600));
  put(r.quantity, R, y, mono(40), "#111", "right");
  y += 32;
  dash(y);
  y += 56;
  for (const row of r.rows) {
    const line = rowText(row);
    const bought = row.mark === "샀음";
    if (bought) {
      c.fillStyle = "#111";
      c.fillRect(X - 14, y - 40, R - X + 28, 54);
    }
    const ink = bought ? "#fff" : "#111";
    put(row.date, X, y, mono(32), ink);
    put(line.calls, X + 140, y, sans(32), ink);
    put(row.mark, X + 440, y, sans(32, 600), ink);
    put(line.pct, R, y, mono(32), bought ? "#fff" : COLOR[trend(row.pct)], "right");
    y += 58;
  }
  y -= 22;
  dash(y);
  y += 58;
  for (const [label, value] of r.totals) {
    put(label, X, y, sans(34));
    put(value, R, y, mono(36), "#111", "right");
    y += 62;
  }
  y += 44;
  put(r.result.label, X, y, serif(56));
  put(r.result.value, R, y, mono(r.result.value.length > 10 ? 62 : 76), "#111", "right");
  y += 50;
  dash(y);
  y += 58;
  put(`출처: GenRank.com ${info.measured} 측정 · 시세: 업비트`, W / 2, y, sans(28, 600), "#111", "center");
  y += 44;
  put("과거 수익률 실험이며 투자 권유 아님", W / 2, y, sans(28), "#595959", "center");
  y += 44;
  put(info.site, W / 2, y, sans(28), "#595959", "center");

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG 변환 실패"))), "image/png"),
  );
}
