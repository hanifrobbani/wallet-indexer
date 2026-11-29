import { SortingOrder } from "alchemy-sdk";
import { CHAIN_NAMES, ChainName, getChains } from "../alchemy/client";
import { CheckResult } from "../types/wallet";
import { errMessage, withRetry } from "../utils/retry";

/**
 * Apakah wallet pernah punya transaksi (masuk ATAU keluar) di salah satu chain,
 * sejak awal hidupnya. Berhenti di bukti pertama yang ditemukan.
 */
export async function hasLifetimeActivity(wallet: string): Promise<boolean> {
  const chains = getChains();
  for (const name of CHAIN_NAMES) {
    const { client, categories } = chains[name];

    // 1. Nonce > 0 berarti pernah mengirim transaksi (paling murah).
    const nonce = await withRetry(() => client.core.getTransactionCount(wallet));
    if (nonce > 0) return true;

    // 2. Pernah menerima / mengirim aset (termasuk smart wallet yang nonce-nya 0).
    for (const dir of ["toAddress", "fromAddress"] as const) {
      const res = await withRetry(() =>
        client.core.getAssetTransfers({ [dir]: wallet, category: categories, maxCount: 1 })
      );
      if (res.transfers.length > 0) return true;
    }
  }
  return false;
}

/**
 * Menghitung jumlah transaksi unik (masuk + keluar, total semua chain) sejak blok tertentu.
 * Berhenti lebih awal begitu `stopAt` tercapai supaya hemat kuota API.
 */
export async function countTxSince(
  wallet: string,
  fromBlocks: Record<ChainName, number>,
  stopAt: number
): Promise<number> {
  const chains = getChains();
  let total = 0;

  for (const name of CHAIN_NAMES) {
    const { client, categories } = chains[name];
    const hashes = new Set<string>(); // satu tx bisa menghasilkan beberapa transfer

    for (const dir of ["fromAddress", "toAddress"] as const) {
      let pageKey: string | undefined;
      do {
        const res = await withRetry(() =>
          client.core.getAssetTransfers({
            [dir]: wallet,
            category: categories,
            fromBlock: "0x" + fromBlocks[name].toString(16),
            order: SortingOrder.ASCENDING,
            maxCount: 1000,
            pageKey,
          })
        );
        for (const t of res.transfers) hashes.add(t.hash);
        if (total + hashes.size >= stopAt) return total + hashes.size;
        pageKey = res.pageKey;
      } while (pageKey);
    }
    total += hashes.size;
  }
  return total;
}

/**
 * Mengecek satu wallet.
 * - fromBlocks null  => mode full: aktif jika punya transaksi seumur hidup.
 * - fromBlocks diisi => aktif jika transaksi di periode >= minTx.
 * Wallet tanpa transaksi seumur hidup selalu "eliminated".
 */
export async function checkWallet(
  wallet: string,
  fromBlocks: Record<ChainName, number> | null,
  minTx: number
): Promise<CheckResult> {
  try {
    if (!fromBlocks) {
      return (await hasLifetimeActivity(wallet))
        ? { status: "active", periodTx: 0 }
        : { status: "eliminated" };
    }

    const periodTx = await countTxSince(wallet, fromBlocks, minTx);
    if (periodTx >= minTx) return { status: "active", periodTx };
    // Ada tx di periode => pasti punya tx seumur hidup, tidak perlu cek ulang.
    if (periodTx > 0 || (await hasLifetimeActivity(wallet))) return { status: "inactive", periodTx };
    return { status: "eliminated" };
  } catch (err) {
    return { status: "failed", error: errMessage(err) };
  }
}
