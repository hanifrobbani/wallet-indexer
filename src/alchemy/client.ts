import { Alchemy, Network } from "alchemy-sdk";

export const alchemyClients = {
  eth: new Alchemy({
    apiKey: process.env.ALCHEMY_ETH_API_KEY!,
    network: Network.ETH_MAINNET,
  }),

  bnb: new Alchemy({
    apiKey: process.env.ALCHEMY_BNB_API_KEY!,
    network: Network.BNB_MAINNET,
  }),

  base: new Alchemy({
    apiKey: process.env.ALCHEMY_BASE_API_KEY!,
    network: Network.BASE_MAINNET,
  }),

  arbitrum: new Alchemy({
    apiKey: process.env.ALCHEMY_ARB_API_KEY!,
    network: Network.ARB_MAINNET,
  }),
};
