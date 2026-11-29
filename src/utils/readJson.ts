import fs from "fs/promises";
import path from "path";
import { WalletInput } from "../types/wallet";

/**
 * Membaca file input. Menerima:
 *   [{ "wallet": "0x..", "type": "gtd" }, ...]   (type opsional)
 *   ["0x..", "0x.."]
 */
export async function readWalletJson(filePath: string): Promise<WalletInput[]> {
  const raw = await fs.readFile(path.resolve(filePath), "utf-8");
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error("File input harus berupa array JSON");

  return data.map((item, i) => {
    if (typeof item === "string") return { wallet: item };
    if (item && typeof item.wallet === "string") {
      return typeof item.type === "string"
        ? { wallet: item.wallet, type: item.type }
        : { wallet: item.wallet };
    }
    throw new Error(`Entri ke-${i + 1} tidak punya field "wallet"`);
  });
}
