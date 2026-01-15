import { alchemyClients } from "../alchemy/client";
import { WalletInput, ValidWallet } from "../types/wallet";

const CHAINS = ["eth", "bnb", "base", "arbitrum"] as const;

export async function checkWallet(
  wallet: WalletInput
): Promise<ValidWallet[]> {
  const results: ValidWallet[] = [];

  for (const chain of CHAINS) {
    const client = alchemyClients[chain];
    if (!client) continue;

    try {
      const txCount = await client.core.getTransactionCount(wallet.wallet);

      if (txCount > 0) {
        results.push({
          wallet: wallet.wallet,
          chain,
          txCount,
        });
      }
    } catch (err) {
      console.error(`[${chain}] error`, wallet.wallet);
    }
  }

  return results;
}
