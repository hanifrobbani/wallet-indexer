import { WalletInput } from "../types/wallet";

const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;

export interface DedupeResult {
  unique: WalletInput[];
  duplicates: number;
  invalid: string[];
}

/**
 * Menghapus wallet duplikat (case-insensitive, entri pertama yang dipakai)
 * dan membuang alamat yang formatnya tidak valid. Alamat dinormalisasi ke lowercase.
 */
export function dedupeWallets(wallets: WalletInput[]): DedupeResult {
  const seen = new Set<string>();
  const unique: WalletInput[] = [];
  const invalid: string[] = [];
  let duplicates = 0;

  for (const w of wallets) {
    const addr = w.wallet.trim();
    if (!ADDRESS_RE.test(addr)) {
      invalid.push(w.wallet);
      continue;
    }
    const key = addr.toLowerCase();
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    unique.push({ ...w, wallet: key });
  }

  return { unique, duplicates, invalid };
}
