import fs from "fs/promises";
import path from "path";
import { confirm, input, number, select } from "@inquirer/prompts";
import { InactiveAction, PeriodMode, RunOptions } from "../types/wallet";

export const DATA_DIR = "./src/data";

export const MODE_LABEL: Record<PeriodMode, string> = {
  full: "Full cek (dari awal hidup wallet sampai sekarang)",
  "1m": "1 bulan terakhir",
  "3m": "3 bulan terakhir",
  "6m": "6 bulan terakhir",
  "12m": "1 tahun terakhir",
};

export async function askOptions(): Promise<RunOptions> {
  const files = (await fs.readdir(DATA_DIR)).filter((f) => f.toLowerCase().endsWith(".json"));
  if (files.length === 0) throw new Error(`Tidak ada file .json di ${DATA_DIR}`);

  const inputFile = await select({
    message: "Pilih file wallet yang mau difilter:",
    choices: files.map((f) => ({ name: f, value: path.join(DATA_DIR, f) })),
  });

  const mode = await select<PeriodMode>({
    message: "Bentuk filterasi wallet (dihitung dari semua chain: ETH, BNB, Base, Arbitrum):",
    choices: (Object.keys(MODE_LABEL) as PeriodMode[]).map((m) => ({ name: MODE_LABEL[m], value: m })),
  });

  let minTx = 1;
  let inactiveAction: InactiveAction = { kind: "discard" };

  if (mode !== "full") {
    minTx =
      (await number({
        message: `Minimal berapa transaksi di ${MODE_LABEL[mode]} agar wallet dianggap aktif?`,
        default: 1,
        min: 1,
        required: true,
      })) ?? 1;

    const kind = await select<"discard" | "mark">({
      message: `Wallet yang transaksinya di ${MODE_LABEL[mode]} kurang dari ${minTx} mau diapakan?`,
      choices: [
        { name: "Buang (tidak masuk list akhir)", value: "discard" },
        { name: "Tandai (tambah field type)", value: "mark" },
      ],
    });

    if (kind === "mark") {
      const activeLabel = await input({
        message: `Tanda untuk wallet AKTIF (>= ${minTx} tx):`,
        default: "gtd",
        validate: (v) => v.trim() !== "" || "Tidak boleh kosong",
      });
      const inactiveLabel = await input({
        message: `Tanda untuk wallet TIDAK AKTIF (< ${minTx} tx):`,
        default: "fcfs",
        validate: (v) => v.trim() !== "" || "Tidak boleh kosong",
      });
      inactiveAction = { kind: "mark", activeLabel: activeLabel.trim(), inactiveLabel: inactiveLabel.trim() };
    }
  }

  const format = await select<"json" | "csv">({
    message: "Data hasil mau disimpan dalam format apa?",
    choices: [
      { name: "JSON", value: "json" },
      { name: "CSV", value: "csv" },
    ],
  });

  const opts: RunOptions = { inputFile, mode, minTx, inactiveAction, format };
  printSummary(opts);
  if (!(await confirm({ message: "Mulai proses?", default: true }))) {
    throw new Error("Dibatalkan oleh user");
  }
  return opts;
}

function printSummary(o: RunOptions) {
  console.log("\n--- Ringkasan ---");
  console.log(`File input : ${o.inputFile}`);
  console.log(`Mode       : ${MODE_LABEL[o.mode]}`);
  if (o.mode !== "full") {
    console.log(`Ambang     : >= ${o.minTx} transaksi (total semua chain)`);
    console.log(
      o.inactiveAction.kind === "discard"
        ? "Tidak aktif: dibuang"
        : `Tandai     : aktif = "${o.inactiveAction.activeLabel}", tidak aktif = "${o.inactiveAction.inactiveLabel}"`
    );
  }
  console.log(`Format     : ${o.format.toUpperCase()}`);
  console.log("Wallet tanpa transaksi seumur hidup otomatis tereliminasi.\n");
}
