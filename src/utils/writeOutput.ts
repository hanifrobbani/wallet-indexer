import fs from "fs/promises";
import path from "path";
import { Parser } from "json2csv";

/** Menulis array object ke JSON atau CSV. Kolom CSV diambil dari semua key yang muncul. */
export async function writeOutput(
  filePathNoExt: string,
  data: object[],
  format: "json" | "csv"
): Promise<string> {
  const filePath = `${filePathNoExt}.${format}`;
  await fs.mkdir(path.dirname(filePath), { recursive: true });

  let content: string;
  if (format === "json") {
    content = JSON.stringify(data, null, 2);
  } else {
    const fields = [...new Set(data.flatMap((d) => Object.keys(d)))];
    content = data.length ? new Parser({ fields }).parse(data) : "";
  }

  await fs.writeFile(filePath, content, "utf-8");
  return filePath;
}
