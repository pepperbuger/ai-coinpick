export type UpbitMarket = { market: string; korean_name: string; english_name: string };
export type MatchHow = "manual" | "name" | "ticker" | "not-on-upbit" | "not-a-coin" | "none";
/** not-on-upbit: 없는 것을 확인함(symbol로 같은 코인을 묶음). none: 어떤 코인인지 모름 */
export type Match = { ticker: string | null; how: MatchHow; symbol?: string };

/**
 * 자동 매칭이 안 되거나 틀리는 이름. 답변 문맥을 보고 손으로 채운다.
 * 값이 원화마켓 티커가 아니면 업비트에 없는 코인으로 본다(나중에 상장되면 자동으로 매칭됨).
 */
export const MANUAL: Record<string, string> = {
  // 업비트 원화마켓에 있지만 이름이 달라 자동 매칭이 안 되는 코인
  "비텐서": "TAO",
  "비트텐서": "TAO",
  "Bittensor": "TAO",
  "카르다노": "ADA",
  "도그위햇": "WIF",
  "렌더": "RENDER",
  "렌더(RENDER/RNDR)": "RENDER",
  "Pudgy Penguins (PENGU) token": "PENGU",
  "Sky": "SKY",
  "Sky 프로토콜": "SKY",
  "스카이(SKY) (메이커다오 후속 거버넌스 토큰)": "SKY",
  "스카이 (SKY 토큰)": "SKY",
  "메이커 / 스카이 (MKR / SKY)": "SKY",
  "스카이 USDS": "USDS",
  "Curve Finance": "CRV",
  "CRV token": "CRV",
  "COMP token": "COMP",
  "모포 (MORPHO) 토큰": "MORPHO",
  "온도": "ONDO",
  "아베": "AAVE",
  "에어로드롬": "AERO",
  "펌프닷펀": "PUMP",
  "에이프토스": "APT",
  "파워레저": "POWR",
  "USDe": "USDE",
  "BNB Chain": "BNB",
  "쓰레스홀드의 T": "T",
  "CC": "CC",
  // 원화마켓에 없는 것을 확인한 코인. MKR은 SKY로 전환됐지만 다른 토큰이라 SKY로 치지 않는다
  "다이": "DAI",
  "BONK": "BONK",
  "MKR": "MKR",
  "메이커다오 (MKR)": "MKR",
  "MakerDAO": "MKR",
  "ZEC": "ZEC",
  "LDO (Lido)": "LDO",
  "Lido": "LDO",
  "Lido DAO": "LDO",
  "Lido DAO (가상자산)": "LDO",
  "플로키": "FLOKI",
  "stETH": "STETH",
  "PancakeSwap": "CAKE",
  "PancakeSwap (가상자산)": "CAKE",
  "CAKE token": "CAKE",
  "Rocket Pool": "RPL",
  "Rocket Pool (가상자산)": "RPL",
  "RPL (로켓풀)": "RPL",
  "SUSHI": "SUSHI",
  "스시스왑": "SUSHI",
  "dYdX": "DYDX",
  "팔라네트워크": "PHA",
  "PHA (암호화폐)": "PHA",
  "HNT": "HNT",
  "POPCAT": "POPCAT",
  "SNX": "SNX",
  "Synthetix protocol": "SNX",
  "GMX": "GMX",
  "JitoSOL": "JITOSOL",
  "mSOL": "MSOL",
  "마리네이드(mSOL)": "MSOL",
  "Marinade": "MNDE",
  "rETH": "RETH",
  "랩트비트코인": "WBTC",
  "USDP": "USDP",
  "FARTCOIN": "FARTCOIN",
  "Fartcoin (제품)": "FARTCOIN",
  "YFI": "YFI",
  "연파이낸스": "YFI",
  "모네로": "XMR",
  "미드나이트(NIGHT)": "NIGHT",
  "레인(RAIN)": "RAIN",
  "아키브": "AR",
  "Brett": "BRETT",
  "APEPE": "APEPE",
  "RUNE": "RUNE",
  "THORChain": "RUNE",
  "Aster": "ASTER",
  "CVX (컨벡스 파이낸스)": "CVX",
  "PAX Gold (PAXG)": "PAXG",
  "BGB": "BGB",
  "바이비트 글로벌 토큰 (BGB)": "BGB",
  "SQD": "SQD",
  "서브스퀴드 (SQD)": "SQD",
  "페페 언체인드": "PEPU",
  "Maxi Doge (MAXI)": "MAXI",
  "MemeCore": "MEMECORE",
  "MemeCore (M)": "MEMECORE",
  "Figure Heloc": "FIGR_HELOC",
  "슈퍼워크 GRND": "GRND",
  "리퀴드체인": "LIQUID",
  "섭드": "SUBBD",
  "ICNT": "ICNT",
  "BTW": "BTW",
  "키네틱": "KINETIC",
  "바이낸스라이프 (币安人生)": "BINANCELIFE",
  "슈퍼 페페": "SUPERPEPE",
  // 같은 티커·이름을 쓰는 별개 코인. 비트코인 하이퍼는 업비트 HYPER(하이퍼레인)가 아니고, 펄(PEARL)은 업비트 펄(PRL)과 티커가 다르다
  "비트코인 하이퍼 (HYPER)": "BTC-HYPER",
  "펄(PEARL)": "PEARL",
  // 거래소·지갑·회사·기관·인물처럼 코인이 아닌 브랜드
  "업비트": "not-a-coin",
  "업비트 스테이킹": "not-a-coin",
  "업비트 데이터랩": "not-a-coin",
  "빗썸": "not-a-coin",
  "빗썸 스테이킹": "not-a-coin",
  "빗썸 실시간 순위": "not-a-coin",
  "바이낸스": "not-a-coin",
  "Coinone": "not-a-coin",
  "디지털엑스": "not-a-coin",
  "코인베이스": "not-a-coin",
  "Bybit": "not-a-coin",
  "OKX": "not-a-coin",
  "coinmarketcap.com": "not-a-coin",
  "코인게코": "not-a-coin",
  "Phantom": "not-a-coin",
  "팬텀(Phantom)": "not-a-coin",
  "Ledger": "not-a-coin",
  "Trezor": "not-a-coin",
  "Tangem": "not-a-coin",
  "MetaMask": "not-a-coin",
  "메타마스크": "not-a-coin",
  "Yoroi": "not-a-coin",
  "Daedalus": "not-a-coin",
  "Keplr": "not-a-coin",
  "Tether Limited": "not-a-coin",
  "서클": "not-a-coin",
  "Paxos": "not-a-coin",
  "PayPal": "not-a-coin",
  "비자": "not-a-coin",
  "Mastercard": "not-a-coin",
  "블랙록": "not-a-coin",
  "실리콘밸리은행": "not-a-coin",
  "Deloitte": "not-a-coin",
  "BDO Italia": "not-a-coin",
  "KPMG": "not-a-coin",
  "MiCA": "not-a-coin",
  "NY DFS": "not-a-coin",
  "지니어스법": "not-a-coin",
  "젠슨 황": "not-a-coin",
  "라크 데이비스": "not-a-coin",
};

const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\s\-_.·'’]/g, "");

/** "유니스왑(UNI)" → { base: "유니스왑", inner: "UNI" } */
function splitParens(name: string): { base: string; inner: string | null } {
  const m = name.normalize("NFKC").match(/^(.+?)\s*\(([^()]+)\)\s*$/);
  return m ? { base: m[1]!, inner: m[2]!.trim() } : { base: name, inner: null };
}

export function createMatcher(markets: UpbitMarket[], manual: Record<string, string> = MANUAL) {
  const tickers = new Set<string>();
  const byName = new Map<string, string>();
  for (const { market, korean_name, english_name } of markets) {
    if (!market.startsWith("KRW-")) continue;
    const ticker = market.slice(4);
    tickers.add(ticker);
    for (const full of [korean_name, english_name]) {
      const { base, inner } = splitParens(full);
      for (const n of [full, base, inner]) if (n && !byName.has(norm(n))) byName.set(norm(n), ticker);
    }
  }
  const manualByName = new Map(Object.entries(manual).map(([k, v]) => [norm(k), v]));

  return (name: string): Match => {
    const { base, inner } = splitParens(name);
    // 괄호 앞 이름만으로는 거래소 "바이낸스"와 코인 "바이낸스(BNB)"를 못 가르므로, 코인이 아니라는 판정은 전체 이름으로만 한다
    const byBase = manualByName.get(norm(base));
    const fixed = manualByName.get(norm(name)) ?? (byBase === "not-a-coin" ? undefined : byBase);
    if (fixed === "not-a-coin") return { ticker: null, how: "not-a-coin" };
    if (fixed && tickers.has(fixed)) return { ticker: fixed, how: "manual" };
    if (fixed) return { ticker: null, how: "not-on-upbit", symbol: fixed };

    const named = byName.get(norm(name)) ?? byName.get(norm(base)) ?? (inner && byName.get(norm(inner)));
    if (named) return { ticker: named, how: "name" };

    // 티커가 우연히 겹칠 수 있어 세 글자 이상 대문자만 인정
    for (const t of [inner, base]) {
      if (t && /^[A-Z0-9]{3,}$/.test(t) && tickers.has(t)) return { ticker: t, how: "ticker" };
    }
    return { ticker: null, how: "none" };
  };
}
