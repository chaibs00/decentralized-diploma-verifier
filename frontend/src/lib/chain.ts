/**
 * The blockchain the frontend reads: Ethereum Sepolia.
 *
 * Contract addresses come from frontend/.env (copied from blockchain/deployments/sepolia.json).
 * The RPC is a public Sepolia node by default, so no private key or API key ends up in the browser.
 */

const env = import.meta.env;

export const CHAIN = {
  name: "Sepolia",
  chainId: 11155111,
  rpcUrl: (env["VITE_RPC_URL"] as string | undefined) || "https://ethereum-sepolia-rpc.publicnode.com",
  explorer: "https://sepolia.etherscan.io",
  issuerRegistry: (env["VITE_ISSUER_REGISTRY"] as string | undefined) ?? "",
  diplomaRegistry: (env["VITE_DIPLOMA_REGISTRY"] as string | undefined) ?? "",
};

/** Etherscan page of a transaction. */
export const txUrl = (txHash: string) => `${CHAIN.explorer}/tx/${txHash}`;

/** Etherscan page of an address (account or contract). */
export const addressUrl = (address: string) => `${CHAIN.explorer}/address/${address}`;