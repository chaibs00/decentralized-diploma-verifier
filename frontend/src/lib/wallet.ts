/**
 * MetaMask connection (EIP-1193 provider in window.ethereum).
 *
 * Graduate space: only reads the account address.
 * University space: also signs a sign-in message (free: no transaction, no gas).
 * The network does not matter here: an address is the same on every network.
 */

import { hexlify, toUtf8Bytes } from "ethers";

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

/** MetaMask error → our error. */
function toWalletError(e: unknown): WalletError {
  if (e instanceof WalletError) return e;
  const code = (e as { code?: number }).code;
  if (code === 4001) return new WalletError("rejected"); // the user clicked "Cancel"
  if (code === -32002) return new WalletError("pending"); // a MetaMask popup is already open
  return new WalletError("generic");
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
    throw toWalletError(e);
  }
}

/** Asks MetaMask to sign a text message (personal_sign). Returns the signature "0x…". */
export async function signMessage(address: string, message: string): Promise<string> {
  const eth = getProvider();
  if (!eth) throw new WalletError("noWallet");
  try {
    const signature = await eth.request({ method: "personal_sign", params: [hexlify(toUtf8Bytes(message)), address] });
    if (typeof signature !== "string") throw new WalletError("generic");
    return signature;
  } catch (e) {
    throw toWalletError(e);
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