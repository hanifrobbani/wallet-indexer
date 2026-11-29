import { Alchemy } from "alchemy-sdk";
import { withRetry } from "../utils/retry";

/**
 * Mencari nomor blok pertama yang timestamp-nya >= targetTs (detik)
 * dengan binary search (~30 request per chain, dijalankan sekali saja).
 */
export async function findBlockByTimestamp(client: Alchemy, targetTs: number): Promise<number> {
  const latest = await withRetry(() => client.core.getBlockNumber());
  const ts = async (n: number) => (await withRetry(() => client.core.getBlock(n))).timestamp;

  if ((await ts(latest)) < targetTs) return latest;

  let lo = 0;
  let hi = latest;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if ((await ts(mid)) < targetTs) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Timestamp (detik) untuk N bulan yang lalu dari sekarang. */
export function monthsAgoTimestamp(months: number): number {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return Math.floor(d.getTime() / 1000);
}
