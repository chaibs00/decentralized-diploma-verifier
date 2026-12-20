/**
 * Verifies a diploma (JWT) directly on the Ethereum blockchain, from the browser,
 * without the university's backend. Same 4 checks and same answer as POST /verify:
 *
 *   1. signature      the JWT was signed by the key behind the university's DID (iss)
 *   2. onChain        its keccak256 fingerprint is recorded in DiplomaRegistry, by that university
 *   3. trustedIssuer  the university is in IssuerRegistry
 *   4. notRevoked     the university has not revoked it
 *
 * Only reads the blockchain: free, no wallet needed.
 * If the blockchain can't be reached, falls back to the backend (POST /verify).
 */

import {
  Contract,
  JsonRpcProvider,
  Signature,
  SigningKey,
  computeAddress,
  getAddress,
  hexlify,
  keccak256,
  sha256,
  toUtf8Bytes,
} from "ethers";

import { api, type VerifyResponse, type VerifyResult } from "@/lib/api";
import { CHAIN } from "@/lib/chain";

// Only the functions we call (human-readable ABI)
const ISSUER_REGISTRY_ABI = [
  "function isTrustedIssuer(address issuer) view returns (bool)",
  "function getIssuerName(address issuer) view returns (string)",
];
const DIPLOMA_REGISTRY_ABI = [
  "function verifyDiploma(bytes32 diplomaHash) view returns (bool exists, address issuer, uint256 issuedAt, bool revoked)",
];

function base64UrlToBytes(part: string): Uint8Array {
  const b64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

function decodeJsonPart(part: string): Record<string, unknown> {
  return JSON.parse(new TextDecoder().decode(base64UrlToBytes(part))) as Record<string, unknown>;
}

/** "did:ethr:sepolia:0xABC…" → "0xABC…" (null if it isn't a did:ethr with an address). */
function addressFromDid(did: unknown): string | null {
  if (typeof did !== "string" || !did.startsWith("did:ethr:")) return null;
  const last = did.split(":").pop() ?? "";
  return /^0x[a-fA-F0-9]{40}$/.test(last) ? getAddress(last) : null;
}

/**
 * ES256K: a 64-byte signature (r || s) over SHA-256("header.payload").
 * We recover the public key that signed it and compare its address with the DID's address.
 */
function checkSignature(jwt: string, expectedAddress: string): boolean {
  try {
    const [headerPart, payloadPart, signaturePart] = jwt.split(".");
    if (!headerPart || !payloadPart || !signaturePart) return false;
    if (decodeJsonPart(headerPart)["alg"] !== "ES256K") return false;

    const signature = base64UrlToBytes(signaturePart);
    if (signature.length !== 64) return false;
    const digest = sha256(toUtf8Bytes(`${headerPart}.${payloadPart}`));
    const r = hexlify(signature.slice(0, 32));
    const s = hexlify(signature.slice(32));

    // ES256K has no recovery id (v), so we try both possible values
    return [27, 28].some((v) => {
      try {
        const publicKey = SigningKey.recoverPublicKey(digest, Signature.from({ r, s, v }));
        return computeAddress(publicKey) === expectedAddress;
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

/** The 4 checks, read directly from the Sepolia contracts. Throws if the blockchain can't be reached. */
async function verifyOnChain(jwt: string): Promise<VerifyResponse> {
  if (!CHAIN.issuerRegistry || !CHAIN.diplomaRegistry) {
    throw new Error("Contract addresses missing: set VITE_ISSUER_REGISTRY and VITE_DIPLOMA_REGISTRY");
  }

  const token = jwt.trim();
  const payloadPart = token.split(".")[1] ?? "";
  const issuerAddress = addressFromDid(decodeJsonPart(payloadPart)["iss"]);

  const provider = new JsonRpcProvider(CHAIN.rpcUrl, CHAIN.chainId, { staticNetwork: true });
  const diplomaRegistry = new Contract(CHAIN.diplomaRegistry, DIPLOMA_REGISTRY_ABI, provider);
  const issuerRegistry = new Contract(CHAIN.issuerRegistry, ISSUER_REGISTRY_ABI, provider);

  // Same fingerprint as the backend: keccak256 of the JWT text
  const diplomaHash = keccak256(toUtf8Bytes(token));

  const [onChainResult, trusted, issuerName] = await Promise.all([
    diplomaRegistry.getFunction("verifyDiploma")(diplomaHash),
    issuerAddress ? issuerRegistry.getFunction("isTrustedIssuer")(issuerAddress) : false,
    issuerAddress ? issuerRegistry.getFunction("getIssuerName")(issuerAddress) : "",
  ]);
  const [exists, anchoredBy, issuedAt, revoked] = onChainResult as unknown as [boolean, string, bigint, boolean];

  const checks = {
    signature: issuerAddress !== null && checkSignature(token, issuerAddress),
    onChain: exists && issuerAddress !== null && getAddress(anchoredBy) === issuerAddress,
    trustedIssuer: Boolean(trusted),
    notRevoked: exists && !revoked,
  };

  let result: VerifyResult = "invalid";
  if (checks.signature && checks.onChain && checks.trustedIssuer) {
    result = checks.notRevoked ? "valid" : "revoked";
  }

  return {
    result,
    checks,
    issuer: issuerAddress ? { address: issuerAddress, name: String(issuerName) } : null,
    issuedAt: exists ? new Date(Number(issuedAt) * 1000).toISOString() : null,
    via: "blockchain",
  };
}

/** Verify a diploma: on the blockchain from the browser first, the backend if that fails. */
export async function verifyJwt(jwt: string): Promise<VerifyResponse> {
  try {
    return await verifyOnChain(jwt);
  } catch (e) {
    console.warn("Direct blockchain verification failed, using the backend instead:", e);
    return { ...(await api.verify(jwt)), via: "backend" };
  }
}