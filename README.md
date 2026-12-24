# AI 코인픽 성적표

**AI가 유망하다던 코인, 그때 샀으면 지금 얼마일까?**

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
| `/` | 꾹 참기와 안 산 영수증, 사려던 코인 기록, 안 산 코인 장부, 계산기, 나 대 AI, 매주 다시 계산하는 발견 3개, 이번 주 답안지 |
| `/q/[slug]` | 질문별 주간 기록과 AI별 성적 |
| `/coin/[ticker]` | 코인별로 어느 AI가 언제 불렀는지와 수익률 |
| `/about` | 채점 방법과 빠지는 코인 |

모든 페이지는 빌드할 때 정적 HTML로 만들고, 실행 중에는 외부 API를 부르지 않습니다. 질문을 바꾸면 미리 만든 `/picks/[slug]` JSON을 받습니다. 숫자 옆에는 그 숫자가 나온 GenRank.com 질문이나 코인 페이지 링크와 측정 주를 적습니다.

### 안 될 때

| 상황 | 화면 |
| --- | --- |
| 응답이 2.5초 넘게 늦음 | "평소보다 오래 걸립니다" |
| 연결 실패, 15초 초과, 형식이 다른 응답 | "데이터를 가져오지 못했습니다"와 다시 시도 단추 |
| GenRank나 업비트 오류로 월요일 갱신이 하루 넘게 밀림 | "이번 주 자료를 아직 받지 못했습니다"와 지금 숫자의 측정일 |
| 조건에 맞는 코인이 없음 | 까닭과 "3곳 이상이 부른 코인으로 보기" 단추 |
| 아직 한 주가 안 지남 | 채점하는 날짜 |
| 업비트에 없거나 상장 전인 코인 | 뺀 코인 이름, "그 주 시세 없음" |
| AI가 부른 적 없는 코인 | "한 번도 부르지 않은 코인"과 그 코인의 주별 등락 |
| 브라우저가 저장을 막음 | 장부에 적지 못했다는 안내 |

코드는 [components/states.tsx](components/states.tsx), [components/Late.tsx](components/Late.tsx), [components/Ledger.tsx](components/Ledger.tsx)에 있습니다.

### 휴대폰 화면

폭 320, 360, 390, 430, 768, 1280px에서 `/`, `/q/[slug]`, `/coin/[ticker]`, `/about`을 열어 확인했습니다(2026-12-24). 24가지 모두 가로로 넘치거나 잘린 글자가 없고, 단추 높이는 44px 이상입니다. 폭 390px에서는 주소창을 뺀 높이 664px 안에 "꾹 눌러서 참기" 단추까지 들어옵니다. 860px부터 두 단으로 바뀝니다.

첫 화면은 검은 계산대에서 흰 영수증이 올라오는 모습이고, 나머지는 신문 시세면처럼 흰 종이에 검은 글자와 괘선만 씁니다. 색은 오른 값(빨강)과 내린 값(파랑)에만 씁니다. 제목은 명조, 숫자는 고정폭 글꼴입니다. 규칙은 [app/globals.css](app/globals.css)에 있습니다.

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
