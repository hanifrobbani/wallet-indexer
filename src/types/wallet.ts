/** Satu entri dari file input. `type` opsional (misal "gtd" / "fcfs"). */
export interface WalletInput {
  wallet: string;
  type?: string;
}

/** Entri yang ditulis ke file output. */
export interface WalletOutput {
  wallet: string;
  type?: string;
}

export interface FailedWallet {
  wallet: string;
  error: string;
}

export type PeriodMode = "full" | "1m" | "3m" | "6m" | "12m";

export type InactiveAction =
  | { kind: "discard" }
  | { kind: "mark"; activeLabel: string; inactiveLabel: string };

export interface RunOptions {
  inputFile: string;
  mode: PeriodMode;
  /** Minimal jumlah transaksi (total semua chain) di periode agar dianggap aktif. */
  minTx: number;
  inactiveAction: InactiveAction;
  format: "json" | "csv";
}

/** Hasil pengecekan satu wallet. */
export type CheckResult =
  | { status: "active"; periodTx: number } // memenuhi ambang di periode (atau punya tx untuk mode full)
  | { status: "inactive"; periodTx: number } // punya tx seumur hidup, tapi tidak memenuhi ambang periode
  | { status: "eliminated" } // tidak ada tx sama sekali seumur hidup
  | { status: "failed"; error: string };
