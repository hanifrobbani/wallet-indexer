import fs from "fs/promises";
import path from "path";
import { WalletInput } from "../types/wallet";

export async function readWalletJson(filePath: string): Promise<WalletInput[]> {
  const absPath = path.resolve(filePath);
  const raw = await fs.readFile(absPath, "utf-8");
  return JSON.parse(raw) as WalletInput[];
}
