import "dotenv/config";
import path from "path";
import pLimit from "p-limit";
import { CHAIN_NAMES, ChainName, getChains } from "./alchemy/client";
import { askOptions, DATA_DIR } from "./cli/menu";
import { findBlockByTimestamp, monthsAgoTimestamp } from "./services/blockFinder";
import { checkWallet } from "./services/walletChecker";
import { CheckResult, FailedWallet, PeriodMode, WalletOutput } from "./types/wallet";
import { dedupeWallets } from "./utils/dedupe";
import { readWalletJson } from "./utils/readJson";
import { writeOutput } from "./utils/writeOutput";

const CONCURRENCY = 5;
const MODE_MONTHS: Record<Exclude<PeriodMode, "full">, number> = { "1m": 1, "3m": 3, "6m": 6, "12m": 12 };

async function main() {
  console.log("=== WALLET FILTER ===\n");
  const opts = await askOptions();

  // 1. Baca + hapus duplikat
  const raw = await readWalletJson(opts.inputFile);
  const { unique, duplicates, invalid } = dedupeWallets(raw);
  console.log(`Wallet dibaca: ${raw.length} | duplikat dihapus: ${duplicates} | alamat tidak valid: ${invalid.length}`);
  console.log(`Wallet yang dicek: ${unique.length}\n`);
  if (unique.length === 0) return;

  // 2. Cari blok awal periode di tiap chain (sekali saja)
  let fromBlocks: Record<ChainName, number> | null = null;
  if (opts.mode !== "full") {
    const since = monthsAgoTimestamp(MODE_MONTHS[opts.mode]);
    console.log(`Mencari blok awal periode (sejak ${new Date(since * 1000).toISOString().slice(0, 10)})...`);
    const chains = getChains();
    const entries = await Promise.all(
      CHAIN_NAMES.map(async (c) => [c, await findBlockByTimestamp(chains[c].client, since)] as const)
    );
    fromBlocks = Object.fromEntries(entries) as Record<ChainName, number>;
    for (const [c, b] of entries) console.log(`  ${c.padEnd(9)} blok #${b}`);
    console.log();
  }

  // 3. Cek semua wallet (paralel terbatas)
  const limit = pLimit(CONCURRENCY);
  let done = 0;
  const results: CheckResult[] = await Promise.all(
    unique.map((w) =>
      limit(async () => {
        const r = await checkWallet(w.wallet, fromBlocks, opts.minTx);
        done++;
        const info =
          r.status === "failed" ? `failed (${r.error})` : r.status === "eliminated" ? "eliminated" : `${r.status}${fromBlocks ? ` (${r.periodTx}${r.periodTx >= opts.minTx ? "+" : ""} tx)` : ""}`;
        console.log(`[${done}/${unique.length}] ${w.wallet} -> ${info}`);
        return r;
      })
    )
  );

  // 4. Susun output (urutan sesuai input)
  const passed: WalletOutput[] = [];
  const eliminated: WalletOutput[] = [];
  const failed: FailedWallet[] = [];
  const act = opts.inactiveAction;

  unique.forEach((w, i) => {
    const r = results[i];
    if (r.status === "failed") failed.push({ wallet: w.wallet, error: r.error });
    else if (r.status === "eliminated") eliminated.push(w);
    else if (act.kind === "mark") {
      // type lama ditimpa sesuai hasil filter
      passed.push({ wallet: w.wallet, type: r.status === "active" ? act.activeLabel : act.inactiveLabel });
    } else if (r.status === "active") {
      passed.push(w); // full / discard: type dari input (jika ada) dipertahankan
    }
  });

  // 5. Tulis file
  const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19);
  const outDir = path.join(DATA_DIR, "output", `${opts.mode}_${stamp}`);
  const written = [
    await writeOutput(path.join(outDir, "result"), passed, opts.format),
    await writeOutput(path.join(outDir, "eliminated"), eliminated, opts.format),
  ];
  if (failed.length) written.push(await writeOutput(path.join(outDir, "failed"), failed, opts.format));

  console.log("\n=== SELESAI ===");
  if (act.kind === "mark") {
    const count = (label: string) => passed.filter((p) => p.type === label).length;
    console.log(`Lolos      : ${passed.length} (${act.activeLabel}: ${count(act.activeLabel)}, ${act.inactiveLabel}: ${count(act.inactiveLabel)})`);
  } else {
    console.log(`Lolos      : ${passed.length}`);
    if (opts.mode !== "full") {
      console.log(`Dibuang    : ${results.filter((r) => r.status === "inactive").length} (tidak memenuhi ambang periode)`);
    }
  }
  console.log(`Eliminasi  : ${eliminated.length} (tanpa transaksi seumur hidup)`);
  if (failed.length) console.log(`Gagal cek  : ${failed.length} (error API, lihat file failed — jalankan ulang untuk wallet ini)`);
  console.log("\nFile:");
  written.forEach((f) => console.log("  " + f));
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    if (err?.name === "ExitPromptError" || err?.message === "Dibatalkan oleh user") {
      console.log("\nDibatalkan.");
      process.exit(0);
    }
    console.error("❌ Error:", err?.message ?? err);
    process.exit(1);
  });
