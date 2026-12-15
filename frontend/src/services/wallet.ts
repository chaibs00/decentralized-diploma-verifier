import { DEMO_WALLET_ADDRESS } from "@/data/mockCredentials";

export interface WalletAccount {
  address: string;
  did: string;
  /** "demo" accounts are not backed by a real wallet or network. */
  kind: "demo" | "injected";
}

/**
 * Boundary for wallet access. Replace `demoWalletConnector` with an
 * ethers.js / wagmi implementation without touching the interface.
 */
export interface WalletConnector {
  connect(): Promise<WalletAccount>;
  disconnect(): Promise<void>;
}

export function didFromAddress(address: string, network = "sepolia"): string {
  return `did:ethr:${network}:${address}`;
}

export const demoWalletConnector: WalletConnector = {
  async connect() {
    return {
      address: DEMO_WALLET_ADDRESS,
      did: didFromAddress(DEMO_WALLET_ADDRESS),
      kind: "demo",
    };
  },
  async disconnect() {},
};

export const walletConnector: WalletConnector = demoWalletConnector;
