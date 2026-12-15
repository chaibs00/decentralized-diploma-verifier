import { mockRegistry, trustedIssuers } from "@/data/mockCredentials";
import type { RegistryRecord, TrustedIssuer, VerifiableCredential } from "@/types/credential";

export type VerificationStatus = "VALID" | "INVALID" | "REVOKED";
export type CheckKey = "format" | "issuer" | "registry" | "revocation" | "signature";
export type CheckState = "passed" | "failed" | "not_performed";

export interface VerificationResult {
  status: VerificationStatus;
  /** "demo" results come from local sample records, not a blockchain. */
  mode: "demo" | "live";
  checks: { key: CheckKey; state: CheckState }[];
  credential: VerifiableCredential | null;
  issuer: { did: string; name: string; trusted: boolean; country: string | null } | null;
  verifiedAt: string;
}

/**
 * Boundary for verification. A real implementation resolves the issuer DID,
 * checks the signature and reads the on-chain registry (ethers.js / wagmi / REST).
 */
export interface CredentialVerifier {
  verify(rawJson: string): Promise<VerificationResult>;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parseCredential(rawJson: string): VerifiableCredential | null {
  let data: unknown;
  try {
    data = JSON.parse(rawJson);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;
  const type = data["type"];
  const issuer = data["issuer"];
  const subject = data["credentialSubject"];
  if (
    typeof data["id"] !== "string" ||
    !Array.isArray(data["@context"]) ||
    !Array.isArray(type) ||
    !type.includes("VerifiableCredential") ||
    !isRecord(issuer) ||
    typeof issuer["id"] !== "string" ||
    !isRecord(subject) ||
    !isRecord(subject["degree"])
  ) {
    return null;
  }
  return data as unknown as VerifiableCredential;
}

export function createDemoVerifier(
  registry: Record<string, RegistryRecord>,
  issuers: Record<string, TrustedIssuer>,
): CredentialVerifier {
  return {
    async verify(rawJson) {
      const verifiedAt = new Date().toISOString();
      const credential = parseCredential(rawJson);
      // The demo never checks a signature, so it never reports that check as passed.
      const signature = { key: "signature", state: "not_performed" } as const;

      if (!credential) {
        return {
          status: "INVALID",
          mode: "demo",
          checks: [
            { key: "format", state: "failed" },
            { key: "issuer", state: "not_performed" },
            { key: "registry", state: "not_performed" },
            { key: "revocation", state: "not_performed" },
            signature,
          ],
          credential: null,
          issuer: null,
          verifiedAt,
        };
      }

      const known = issuers[credential.issuer.id];
      const record = registry[credential.id];
      const issuerOk = known !== undefined;
      const registryOk = record !== undefined && record.issuerDid === credential.issuer.id;
      const revoked = registryOk && record.status === "revoked";

      const status: VerificationStatus =
        !issuerOk || !registryOk ? "INVALID" : revoked ? "REVOKED" : "VALID";

      return {
        status,
        mode: "demo",
        checks: [
          { key: "format", state: "passed" },
          { key: "issuer", state: issuerOk ? "passed" : "failed" },
          { key: "registry", state: registryOk ? "passed" : "failed" },
          {
            key: "revocation",
            state: !registryOk ? "not_performed" : revoked ? "failed" : "passed",
          },
          signature,
        ],
        credential,
        issuer: {
          did: credential.issuer.id,
          name: known?.name ?? credential.issuer.name ?? "",
          trusted: issuerOk,
          country: known?.country ?? null,
        },
        verifiedAt,
      };
    },
  };
}

export const credentialVerifier: CredentialVerifier = createDemoVerifier(
  mockRegistry,
  trustedIssuers,
);
