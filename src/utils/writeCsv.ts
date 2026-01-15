import fs from "fs/promises";
import { Parser } from "json2csv";
import { ValidWallet } from "../types/wallet";

export async function writeCsv(
  filePath: string,
  data: ValidWallet[]
) {
  const parser = new Parser({
    fields: ["wallet", "chain", "txCount"],
  });

  const csv = parser.parse(data);
  await fs.writeFile(filePath, csv, "utf-8");
}
