import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw new Error(`${file} 읽기 실패: ${(e as Error).message}`);
  }
}

/** 중간에 끊겨도 반쪽짜리 파일이 남지 않게 임시 파일에 쓰고 이름을 바꾼다 */
export async function writeText(file: string, text: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(`${file}.tmp`, text);
  await rename(`${file}.tmp`, file);
}

export { addDays } from "../../lib/dates";
