# AI 코인픽 성적표

**AI가 유망하다는 코인, 사기 전에 꾹 참아 보세요.**

**[사이트 열기: ai-coinpick.vercel.app](https://ai-coinpick.vercel.app)** · [시연 영상 (57초)](https://youtu.be/V9H6uLU_BJE)

금요일 밤, X에서 "AI가 뽑은 유망 코인" 글을 보고 업비트를 열기 직전인 사람이 쓰는 사이트입니다. 사려던 코인을 고르고 단추를 꾹 누르고 있으면 참는 것, 손을 떼면 그 주에 산 것이 됩니다. AI 6곳(ChatGPT, Claude, Gemini, 구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭)이 그 코인을 부른 지난 8주가 업비트 실제 종가로 지나가고, 지킨 돈이나 놓친 돈이 적힌 **안 산 영수증**이 찍혀 나옵니다. 이번 주는 진짜로 참고 장부에 적으면 다음 월요일에 채점합니다. AI 답변은 [GenRank](https://www.genrank.com) API에서 매주 받습니다.

![휴대폰 화면 셋. 꾹 누르기 전, 누르는 동안 한 주씩 찍히는 영수증, 끝까지 참아 329,273원을 지킨 안 산 영수증](docs/phone.png)

## 할 수 있는 일

- **꾹 참기**: 누르는 동안 한 주에 한 줄씩 영수증이 찍히고, 그 주에 부른 AI에 불이 들어옵니다. 누르고 있기 어려우면 한 주씩 넘길 수 있고 키보드(스페이스)로도 됩니다. 전화가 와서 끊기면 산 것으로 치지 않습니다.
- **안 산 영수증**: 그림으로 저장하거나 휴대폰 공유 창으로 보냅니다.
- **사려던 코인 성적 보기**: 부른 AI 수와 한 주 뒤 등락을 주마다 보여 줍니다.
- **안 산 코인 장부**: 살 뻔한 코인, 주, 금액을 적으면 매주 "안 사서 지킨 돈"이나 "놓친 돈"을 계산합니다. 채점일을 달력에 넣을 수 있고, 장부는 그 기기에만 저장됩니다.
- **AI 말대로 샀다면**: 질문, AI, 시작 주, 금액, 보유 방식을 바꾸면 바로 다시 계산합니다. 2026-52주 측정분 기준, AI 3곳 이상이 같이 부른 알트코인을 10월 25일에 100만 원어치 샀다면 12월 20일에 **651,867원(-34.81%)**, 비트코인만 샀다면 588,555원(-41.14%)입니다.
- **나 대 AI**: 내 코인 3개까지 골라 AI 픽과 겨루고, 그 코인을 장부에 적어 다음 주에 다시 채점합니다. 결과는 PNG 카드나 링크로 보냅니다.

## 데이터에서 찾은 것 (2026-10-25~12-20, 9주)

- **6곳이 다 불러도 구별되지 않았습니다.** AI 6곳이 모두 부른 코인이 다음 주에 오른 것은 57번 중 14번(25%), 같은 주 업비트 원화마켓 코인 전체는 2,389번 중 624번(26%)이었습니다.
- **크게 빠져도 또 부릅니다.** 3곳 이상이 부른 코인이 한 주에 10% 넘게 빠진 51번 가운데 41번은 다음 주에도 3곳 이상이 불렀습니다. 그만큼 빠지지 않았을 때는 136번 중 125번이었습니다.

9주치 표본이고 대부분 하락장이었습니다. 화면의 숫자는 매주 다시 계산하며, 계산은 [lib/findings.ts](lib/findings.ts)에 있습니다.

![컴퓨터 화면. 왼쪽에서 코인을 고르고 오른쪽 계산대에서 꾹 누르면 영수증이 올라온다](docs/home.png)

과거 수익률 실험이며 투자 권유가 아닙니다. AI가 많이 불렀다고 오르는 것도 아닙니다.

> *What if you had bought the coins AI chatbots named? This site scores coins mentioned by six AI services (via the GenRank API) against actual weekly closing prices on Upbit.*

## 실행 방법

Node.js 22 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # GENRANK_API_KEY 채우기
npx tsx scripts/fetch.ts     # 데이터 수집 → data/*.json
npm run dev                  # http://localhost:3000
npm run build && npm start   # 배포와 같은 정적 빌드
npm run report               # 픽 개수와 예시 계산 출력
npm test
```

`data/`가 저장소에 들어 있어 화면만 볼 때는 API 키가 필요 없습니다. 배포할 때 공유 이미지와 사이트맵 주소는 Vercel의 `VERCEL_PROJECT_PRODUCTION_URL`을 쓰고, 다른 곳에 올리면 `NEXT_PUBLIC_SITE_URL`에 주소를 넣습니다.

API 키는 https://www.genrank.com/api-key 에서 발급합니다. `.env.local`은 커밋되지 않습니다. GitHub Actions에서는 저장소 Secrets의 `GENRANK_API_KEY`를 씁니다.

처음 실행하면 질문 8개 × 측정 주 수만큼 GenRank를 호출합니다. 응답은 `.cache/`에 남아 다시 돌려도 재호출하지 않고, 중간에 한도에 걸려도 이어서 받습니다. 호출 간격은 최소 2초이고 키의 분당 한도에 맞춰 늘어납니다.

## 화면

| 주소 | 내용 |
| --- | --- |
| `/` | 꾹 참기와 안 산 영수증, 사려던 코인 기록, 안 산 코인 장부, 계산기, 나 대 AI, 매주 다시 계산하는 발견, 이번 주 답안지 |
| `/q/[slug]` | 질문별 주간 기록과 AI별 성적 |
| `/coin/[ticker]` | 코인별로 어느 AI가 언제 불렀는지와 수익률 |
| `/about` | 채점 방법과 빠지는 코인 |

모든 페이지는 빌드할 때 정적 HTML로 만들고, 실행 중에는 외부 API를 부르지 않습니다. 질문을 바꾸면 미리 만든 `/picks/[slug]` JSON을 받습니다.

### 주소마다 다른 제목, 설명, 공유 그림

| 주소 | `<title>` | `og:image` |
| --- | --- | --- |
| [`/`](https://ai-coinpick.vercel.app/) | AI 코인픽 성적표: AI가 유망하다는 코인, 사기 전에 꾹 참아 보세요 | AI 3곳 이상이 부른 알트코인의 수익률 |
| [`/q/promising-altcoins-ko`](https://ai-coinpick.vercel.app/q/promising-altcoins-ko) | "가장 유망한 알트코인은?" AI 답변 성적 | 그 질문과 수익률 |
| [`/coin/ETH`](https://ai-coinpick.vercel.app/coin/ETH) | 이더리움(ETH), AI가 부른 기록과 수익률 | 그 코인과 수익률 |
| [`/about`](https://ai-coinpick.vercel.app/about) | 채점 방법과 데이터 | 채점 방법 |

`meta description`도 주소마다 그 질문이나 코인의 숫자로 만듭니다. [app/q/[slug]/page.tsx](app/q/%5Bslug%5D/page.tsx)와 [app/coin/[ticker]/page.tsx](app/coin/%5Bticker%5D/page.tsx)의 `generateMetadata`, 같은 폴더의 `opengraph-image.tsx`가 빌드할 때 만들고, 모든 주소는 [sitemap.xml](https://ai-coinpick.vercel.app/sitemap.xml)에 있습니다.

### 숫자에서 GenRank.com으로 가는 링크

숫자 옆에 그 숫자가 나온 GenRank.com 페이지 링크와 측정 주를 적습니다. 주소는 [lib/site.ts](lib/site.ts)에서 만듭니다.

| 화면 | 이어지는 GenRank.com 페이지 (예) |
| --- | --- |
| 안 산 영수증, 사려던 코인 기록 | 그 코인: [이더리움](https://www.genrank.com/ko-kr/e/%EC%9D%B4%EB%8D%94%EB%A6%AC%EC%9B%80) |
| "6곳이 다 불러도" 등 발견 | 근거가 된 질문 5개: [유망한 알트코인](https://www.genrank.com/ko-kr/q/promising-altcoins-ko), [장기 보유할 코인](https://www.genrank.com/ko-kr/q/cryptocurrencies-long-term-holding-ko), [인기 있는 밈코인](https://www.genrank.com/ko-kr/q/popular-meme-coins-ko), [스테이킹할 코인](https://www.genrank.com/ko-kr/q/digital-crypto-best-general-3), [대표 디파이 토큰](https://www.genrank.com/ko-kr/q/leading-defi-tokens-ko) |
| 계산기 결과 | 고른 질문: [유망한 알트코인](https://www.genrank.com/ko-kr/q/promising-altcoins-ko) |
| 이번 주 답안지, `/q/[slug]`의 주별 표 | 그 질문과 표에 나온 코인마다 |
| `/coin/[ticker]` | 그 코인과, 코인이 나온 질문마다 |
| 장부, 코인 목록 | [암호화폐 카테고리](https://www.genrank.com/ko-kr/c/digital-crypto) |

### 안 될 때

실제로 뜨는 안내를 [채점 방법 페이지의 "안 될 때 이렇게 알립니다"](https://ai-coinpick.vercel.app/about#notices)에서 같은 컴포넌트로 볼 수 있습니다.

| 상황 | 화면 |
| --- | --- |
| 응답이 2.5초 넘게 늦음 | "평소보다 오래 걸립니다" |
| 연결 실패, 15초 초과, 형식이 다른 응답 | "데이터를 가져오지 못했습니다"와 다시 시도 단추 |
| GenRank나 업비트 오류로 월요일 갱신이 하루 넘게 밀림 | "이번 주 자료를 아직 받지 못했습니다"와 지금 숫자의 측정일 |
| 조건에 맞는 코인이 없음 | 까닭과 "3곳 이상이 부른 코인으로 보기" 단추 |
| 아직 한 주가 안 지남 | 채점하는 날짜 |
| 업비트에 없거나 상장 전인 코인 | 뺀 코인 이름, "그 주 시세 없음" |
| AI가 부른 적 없는 코인 | "한 번도 부르지 않은 코인"과 그 코인의 주별 등락 |
| 브라우저가 저장을 막음 | "이 브라우저에서는 저장이 막혀 있어 적지 못했습니다" |
| 자바스크립트가 꺼짐 | 단추를 누를 수 없다는 안내와 그대로 볼 수 있는 기록 |

질문을 바꿀 때 받는 자료는 [components/usePicks.ts](components/usePicks.ts)가 느림, 실패, 형식 오류를 가려내고,

```ts
const slow = setTimeout(() => setResult({ key, state: { status: "slow" } }), SLOW_MS);     // 2.5초
const timeout = setTimeout(() => abort.abort("timeout"), TIMEOUT_MS);                      // 15초
fetch(`/picks/${question}`, { signal: abort.signal })
  .then(async (res) => {
    if (!res.ok) throw new Error(`응답 ${res.status}`);
    const body = (await res.json()) as QuestionPicks;
    if (!Array.isArray(body.picks)) throw new Error("형식이 다른 데이터");
    // ...
  })
  .catch(() => { /* 화면을 떠난 경우가 아니면 */ setResult({ key, state: { status: "error" } }); })
```

[components/Simulator.tsx](components/Simulator.tsx)가 상태마다 다른 안내를 띄웁니다. 안내 문구는 [components/states.tsx](components/states.tsx)에 있습니다.

```tsx
{loadedPicks.status === "loading" && <LoadingResult />}
{loadedPicks.status === "slow" && <LoadingResult slow />}
{loadedPicks.status === "error" && <DataError onRetry={loadedPicks.retry} />}
{ai?.status === "empty" && <EmptyResult skipped={ai.skipped} onReset={reset} />}
```

갱신이 밀렸다는 안내는 [components/Late.tsx](components/Late.tsx)가 모든 페이지 위쪽에 띄웁니다. GenRank API가 오류를 내면 [scripts/lib/genrank.ts](scripts/lib/genrank.ts)가 기다렸다 다시 부르고, 그래도 안 되면 지난 자료를 그대로 둡니다.

### 휴대폰 화면

폭 320, 360, 390, 430, 768, 1280px에서 `/`, `/q/[slug]`, `/coin/[ticker]`, `/about`을 열어 확인했습니다(2026-12-24). 24가지 모두 가로로 넘치거나 잘린 글자가 없고, 단추 높이는 44px 이상입니다. 폭 390px에서는 주소창을 뺀 높이 664px 안에 "꾹 눌러서 참기" 단추까지 들어옵니다. 860px부터 두 단으로 바뀝니다.

### 디자인 규칙

첫 화면은 검은 계산대에서 흰 영수증이 올라오는 모습이고, 나머지는 신문 시세면처럼 흰 종이에 검은 글자와 괘선만 씁니다. 그라데이션, 그림자 진 카드, 이모지 아이콘은 쓰지 않습니다. 값은 모두 [app/globals.css](app/globals.css)에 있습니다.

| 항목 | 규칙 |
| --- | --- |
| 순서 | 할 일(꾹 참기) → 결과(영수증) → 근거가 되는 발견 하나 → 그 코인의 기록과 장부 → 계산기 → 나머지 발견과 답안지 |
| 글꼴 | 제목 Noto Serif KR 900, 본문 IBM Plex Sans KR 400/600, 숫자와 영수증 IBM Plex Mono(자릿수가 세로로 맞음) |
| 크기(390px) | 첫 제목 29px, 구역 제목 23px, 본문 16px, 결과 금액 48px, 출처 14px |
| 색 | 바탕 `#fff`, 글자 `#111`, 보조 글자 `#595959`. 오른 값만 빨강 `#c8102e`, 내린 값만 파랑 `#0b50c8` |
| 여백 | 좌우 16px, 구역은 3px 검은 괘선으로 나눔. 계산대만 화면 끝까지 채움 |
| 손가락 | 꾹 참기 단추 높이 72px, 다른 단추 44px 이상. 누르는 동안 글자 선택과 길게 누르기 메뉴를 막음 |
| 움직임 | 영수증이 한 줄씩 올라오는 것과 불러오는 중의 줄뿐. 움직임 줄이기 설정이면 끔 |

## 데이터

| 파일 | 내용 |
| --- | --- |
| `data/picks.json` | 주 · 질문 · AI 서비스별로 답변에 나온 코인 목록(언급 순서) |
| `data/returns.json` | 업비트 원화마켓 코인별 주간 수익률(%) |
| `data/markets.json` | 업비트 티커와 한글 이름 |
| `data/coin-map.json` | GenRank 브랜드 이름 → 업비트 티커, 매칭 방식 |
| `data/meta.json` | 마지막 측정 주, 갱신 시각, 업비트에 없어서 빠진 코인 수, 주별 방법론 버전 |

GenRank 원문 답변과 업비트 시세 원본은 저장소에 올리지 않습니다.

매주 월요일 00:00 UTC(09:00 KST)에 [weekly.yml](.github/workflows/weekly.yml)이 새 측정 주를 받아 `data/`만 커밋하고, 그 커밋으로 사이트가 다시 배포됩니다. 이미 받은 주는 저장해 둔 값을 씁니다.

### 계산 기준

- `week`는 GenRank 측정 주의 시작 일요일(KST)입니다. 매수가는 그 일요일에 끝나는 업비트 주봉의 종가(월요일 09:00 KST)이고, 주간 수익률은 다음 일요일 종가까지입니다. 아직 끝나지 않은 주봉은 쓰지 않습니다.
- 고른 코인을 같은 금액씩 산 것으로 계산하고, 거래 수수료는 넣지 않습니다.
- "매주 갈아타기"는 매주 그 주 픽으로 전액을 다시 나눠 삽니다. 새 픽이 없는 주는 그대로 듭니다.
- "합의"는 정한 수(기본 3곳) 이상의 AI가 같은 주에 부른 코인입니다.
- 장부는 적은 주의 일요일 종가에 샀다고 치고 마지막 일요일 종가까지 채점합니다.
- 업비트 원화마켓에 없거나 그 주에 상장 전인 코인은 빼고, 뺀 목록을 결과에 함께 돌려줍니다.
- 2026-12-06 전에는 GenRank가 구글 AI 모드와 Copilot도 측정했지만, 기간 내내 같은 기준으로 비교하려고 위 6곳만 씁니다.

계산기는 [lib/score.ts](lib/score.ts), 장부는 [lib/ledger.ts](lib/ledger.ts), 꾹 참기와 영수증은 [lib/hold.ts](lib/hold.ts)의 순수 함수로 계산하고 `tests/`에서 검사합니다.

## 사용한 API

GenRank API v2 (`https://www.genrank.com/api/v2`)

- `GET /categories/digital-crypto/history?language=ko&weeks=104&top=1`: 측정이 끝난 주 목록과 방법론 버전
- `GET /questions/{slug}/results?language=ko&week={YYYY-MM-DD}`: 주별 · AI 서비스별 답변에 나온 브랜드

업비트 시세 API (`https://api.upbit.com/v1`, 키 없음)

- `GET /market/all`: 원화마켓 목록과 코인 이름
- `GET /candles/weeks?market=KRW-{티커}&count={개수}`: 주봉 종가

## 출처

- AI 답변: [GenRank.com](https://www.genrank.com)
- 시세: [업비트](https://upbit.com)
