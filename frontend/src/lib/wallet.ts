/**
 * MetaMask connection for the Graduate space (EIP-1193 provider in window.ethereum).
 *
 * Only reads the account address: no transaction, no signature, no gas.
 * The network does not matter here: an address is the same on every network.
 */

interface Eip1193Provider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  on?(event: string, listener: (...args: unknown[]) => void): void;
  removeListener?(event: string, listener: (...args: unknown[]) => void): void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export type WalletErrorKey = "noWallet" | "rejected" | "pending" | "network" | "generic";

export class WalletError extends Error {
  constructor(public readonly key: WalletErrorKey) {
    super(key);
  }
}

function getProvider(): Eip1193Provider | undefined {
  return typeof window === "undefined" ? undefined : window.ethereum;
}

/** First address of a MetaMask accounts list, or null if there is none. */
function firstAccount(accounts: unknown): string | null {
  return Array.isArray(accounts) && typeof accounts[0] === "string" ? accounts[0] : null;
}

/** Opens the MetaMask popup and returns the selected address. */
export async function connectWallet(): Promise<string> {
  const eth = getProvider();
  if (!eth) throw new WalletError("noWallet");
  try {
    const account = firstAccount(await eth.request({ method: "eth_requestAccounts" }));
    if (!account) throw new WalletError("generic");
    return account;
  } catch (e) {
    if (e instanceof WalletError) throw e;
    const code = (e as { code?: number }).code;
    if (code === 4001) throw new WalletError("rejected"); // the user clicked "Cancel"
    if (code === -32002) throw new WalletError("pending"); // a MetaMask popup is already open
    throw new WalletError("generic");
  }
}

/** Calls `listener` when the user switches or disconnects the account in MetaMask. Returns an unsubscribe function. */
export function onAccountsChanged(listener: (account: string | null) => void): () => void {
  const eth = getProvider();
  if (!eth?.on) return () => {};
  const handler = (accounts: unknown) => listener(firstAccount(accounts));
  eth.on("accountsChanged", handler);
  return () => eth.removeListener?.("accountsChanged", handler);
}

/** "0x8ba1f109551bD432803012645Ac136ddd64DBA72" → "0x8ba1…BA72" */
export const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;