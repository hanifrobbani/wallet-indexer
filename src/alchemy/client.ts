import { Alchemy, AssetTransfersCategory as Cat, Network } from "alchemy-sdk";

export type ChainName = "eth" | "bnb" | "base" | "arbitrum";

interface ChainConfig {
  client: Alchemy;
  /** Kategori transfer yang didukung chain ini di Alchemy Transfers API. */
  categories: Cat[];
}

const BASE_CATEGORIES = [Cat.EXTERNAL, Cat.ERC20, Cat.ERC721, Cat.ERC1155];

function makeClient(envKey: string, network: Network): Alchemy {
  const apiKey = process.env[envKey];
  if (!apiKey) throw new Error(`Env ${envKey} belum diisi di .env`);
  return new Alchemy({ apiKey, network, maxRetries: 5 });
}

let cached: Record<ChainName, ChainConfig> | null = null;

/** Dibuat lazy supaya dotenv sudah ter-load sebelum key dibaca. */
export function getChains(): Record<ChainName, ChainConfig> {
  if (cached) return cached;
  cached = {
    eth: {
      client: makeClient("ALCHEMY_ETH_API_KEY", Network.ETH_MAINNET),
      categories: [...BASE_CATEGORIES, Cat.INTERNAL],
    },
    bnb: {
      client: makeClient("ALCHEMY_BNB_API_KEY", Network.BNB_MAINNET),
      categories: [...BASE_CATEGORIES, Cat.INTERNAL],
    },
    base: {
      client: makeClient("ALCHEMY_BASE_API_KEY", Network.BASE_MAINNET),
      categories: [...BASE_CATEGORIES, Cat.INTERNAL],
    },
    // Arbitrum tidak mendukung kategori "internal" di Alchemy.
    arbitrum: {
      client: makeClient("ALCHEMY_ARB_API_KEY", Network.ARB_MAINNET),
      categories: BASE_CATEGORIES,
    },
  };
  return cached;
}

export const CHAIN_NAMES: ChainName[] = ["eth", "bnb", "base", "arbitrum"];
