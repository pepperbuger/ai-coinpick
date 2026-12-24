# AI 코인픽 성적표

**AI가 유망하다던 코인, 그때 샀으면 지금 얼마일까?**

**[사이트 열기: ai-coinpick.vercel.app](https://ai-coinpick.vercel.app)** · [시연 영상 (53초)](https://youtu.be/OE2rXNSSkbI)

![AI 3곳 이상이 같이 부른 알트코인을 10월 25일에 100만 원어치 샀을 때의 결과 화면. 651,867원, -34.81%](docs/home.png)

AI 6곳(ChatGPT, Claude, Gemini, 구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭)이 암호화폐 질문에 답하면서 부른 코인을, 그 주에 샀다면 지금 몇 %인지 업비트 종가로 채점합니다. AI 답변은 [GenRank](https://www.genrank.com) API에서 매주 받습니다.

2026-52주 측정분 기준, AI 3곳 이상이 같이 부른 알트코인을 10월 25일에 100만 원어치 샀다면 12월 20일에 **651,867원(-34.81%)** 입니다. 같은 돈으로 비트코인만 샀다면 588,555원(-41.14%)입니다.

- **조건 바꾸기**: 질문, AI, 시작 주, 금액, 보유 방식을 바꾸면 바로 다시 계산합니다.
- **나 대 AI**: 내 코인 3개까지 골라 AI 픽과 겨룹니다.
- **공유**: 결과를 PNG 카드로 저장하거나, 선택이 담긴 링크로 보냅니다.
- **매주 월요일 갱신**: GitHub Actions가 새 답변과 시세로 다시 채점합니다.

![도지코인과 엑스알피를 고른 내 결과와 AI 픽을 비교한 대결 화면](docs/duel.png)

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
| `/` | 계산기, 나 대 AI, 매주 다시 계산하는 발견 3개, 이번 주 답안지 |
| `/q/[slug]` | 질문별 주간 기록과 AI별 성적 |
| `/coin/[ticker]` | 코인별로 어느 AI가 언제 불렀는지와 수익률 |
| `/about` | 채점 방법과 빠지는 코인 |

모든 페이지는 빌드할 때 정적 HTML로 만들고, 실행 중에는 외부 API를 부르지 않습니다. 질문을 바꾸면 미리 만든 `/picks/[slug]` JSON을 받습니다. 이때 느린 응답, 연결 실패, 살 코인이 없는 경우, 채점 전인 주는 [components/states.tsx](components/states.tsx)의 화면으로 안내합니다.

## 데이터

| 파일 | 내용 |
| --- | --- |
| `data/picks.json` | 주 · 질문 · AI 서비스별로 답변에 나온 코인 목록(언급 순서) |
| `data/returns.json` | 업비트 원화마켓 코인별 주간 수익률(%) |
| `data/markets.json` | 업비트 티커와 한글 이름 |
| `data/coin-map.json` | GenRank 브랜드 이름 → 업비트 티커, 매칭 방식 |
| `data/meta.json` | 마지막 측정 주, 갱신 시각, 업비트에 없어서 빠진 코인 수, 주별 방법론 버전 |

GenRank 원문 답변과 업비트 시세 원본은 저장소에 올리지 않습니다.

매주 월요일 00:00 UTC(09:00 KST)에 [weekly.yml](.github/workflows/weekly.yml)이 새 주를 받아 `data/`만 커밋합니다.

### 계산 기준

- `week`는 GenRank 측정 주의 시작 일요일(KST)입니다. 매수가는 그 일요일에 끝나는 업비트 주봉의 종가(월요일 09:00 KST)이고, 주간 수익률은 다음 일요일 종가까지입니다. 아직 끝나지 않은 주봉은 쓰지 않습니다.
- 고른 코인을 같은 금액씩 산 것으로 계산하고, 거래 수수료는 넣지 않습니다.
- "매주 갈아타기"는 매주 그 주 픽으로 전액을 다시 나눠 삽니다. 새 픽이 없는 주는 그대로 듭니다.
- "합의"는 정한 수(기본 3곳) 이상의 AI가 같은 주에 부른 코인입니다.
- 업비트 원화마켓에 없거나 그 주에 상장 전인 코인은 빼고, 뺀 목록을 결과에 함께 돌려줍니다.
- 2026-12-06 전에는 GenRank가 구글 AI 모드와 Copilot도 측정했지만, 기간 내내 같은 기준으로 비교하려고 위 6곳만 씁니다.

계산은 [lib/score.ts](lib/score.ts)의 순수 함수 하나로 합니다.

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
