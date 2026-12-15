import { mockCredentials, mockRegistry, unknownIssuerSample } from "@/data/mockCredentials";
import type { RegistryStatus, VerifiableCredential } from "@/types/credential";

export interface HeldCredential {
  credential: VerifiableCredential;
  status: RegistryStatus;
}

/** Boundary for loading a holder's credentials. Swap for a REST client later. */
export interface CredentialRepository {
  listForHolder(did: string): Promise<HeldCredential[]>;
}

export const demoCredentialRepository: CredentialRepository = {
  async listForHolder(did) {
    return mockCredentials
      .filter((c) => c.credentialSubject.id === did)
      .map((credential) => ({
        credential,
        status: mockRegistry[credential.id]?.status ?? "active",
      }));
  },
};

export const credentialRepository: CredentialRepository = demoCredentialRepository;

/** A credential used for illustration on public pages. */
export function getShowcaseCredential(): VerifiableCredential | null {
  return mockCredentials[0] ?? null;
}

export type SampleKind = "valid" | "revoked" | "invalid";

/** Ready-made files for trying the verifier. Empty once real data replaces the demo. */
export function getVerificationSamples(): { kind: SampleKind; json: string }[] {
  const samples: { kind: SampleKind; credential: VerifiableCredential | undefined }[] = [
    { kind: "valid", credential: mockCredentials[0] },
    { kind: "revoked", credential: mockCredentials[2] },
    { kind: "invalid", credential: unknownIssuerSample },
  ];
  return samples.flatMap((s) =>
    s.credential ? [{ kind: s.kind, json: JSON.stringify(s.credential, null, 2) }] : [],
  );
}
