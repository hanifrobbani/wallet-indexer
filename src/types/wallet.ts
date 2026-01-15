export interface WalletInput {
  wallet: string;
}

export interface ValidWallet {
  wallet: string;
  chain: string;
  txCount: number;
}
