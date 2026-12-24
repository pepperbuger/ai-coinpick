export const SITE_NAME = "AI 코인픽 성적표";

const host = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = host ? (host.startsWith("http") ? host : `https://${host}`) : "http://localhost:3000";

const GENRANK = "https://www.genrank.com";
export const genrankHome = `${GENRANK}/ko-kr`;
export const genrankQuestion = (slug: string) => `${GENRANK}/ko-kr/q/${slug}`;
export const genrankBrand = (slug: string) => `${GENRANK}/ko-kr/e/${encodeURIComponent(slug)}`;
export const genrankCategory = `${GENRANK}/ko-kr/c/digital-crypto`;
