import "dotenv/config";
import { readWalletJson } from "./utils/readJson";
import { checkWallet } from "./services/walletChecker";
import { writeCsv } from "./utils/writeCsv";

async function main() {
  try {
    console.log("=== STARTING ===");

    console.log("Reading wallets from file...");
    const wallets = await readWalletJson("./src/data/wallets.json");
    console.log(`Found ${wallets.length} wallets`);

    const validResults = [];

    console.log("Starting wallet checks...");
    for (let i = 0; i < wallets.length; i++) {
      const wallet = wallets[i];
      console.log(`\n[${i + 1}/${wallets.length}] Checking: ${wallet.wallet || wallet}`);

      const res = await checkWallet(wallet);
      console.log(`  -> Found ${res.length} valid chains`);
      validResults.push(...res);
    }

    console.log(`\nTotal valid results: ${validResults.length}`);

    if (validResults.length === 0) {
      console.log("No valid wallets found. CSV not generated.");
      return;
    }

    console.log("Writing CSV...");
    await writeCsv("./src/data/result.csv", validResults);

    console.log("✅ DONE! Valid wallets:", validResults.length);
  } catch (err) {
    console.error("❌ Fatal error:", err);
  }
}

console.log("Script loaded, starting main()...");
main().then(() => {
  console.log("Main function completed");
  process.exit(0);
}).catch(err => {
  console.error("Unhandled error:", err);
  process.exit(1);
});