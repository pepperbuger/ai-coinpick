import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "없는 페이지" };

export default function NotFound() {
  return (
    <div className="lede">
      <h1>없는 페이지입니다</h1>
      <p>AI가 아직 부른 적 없는 코인이거나 주소가 바뀌었을 수 있습니다.</p>
      <div className="actions"><Link className="btn main" style={{ display: "inline-flex", alignItems: "center" }} href="/">성적표로 가기</Link></div>
    </div>
  );
}
