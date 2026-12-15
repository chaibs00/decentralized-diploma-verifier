/** Shapes follow the W3C Verifiable Credentials data model (simplified for the prototype). */
export interface VerifiableCredential {
  "@context": string[];
  id: string;
  type: string[];
  issuer: { id: string; name: string };
  issuanceDate: string;
  credentialSubject: {
    id: string;
    name: string;
    studentId: string;
    degree: { type: string; name: string; field: string };
    graduationDate: string;
    honors: string;
  };
  credentialStatus: { id: string; type: string };
  proof: {
    type: string;
    created: string;
    verificationMethod: string;
    proofValue: string;
  };
}

export type RegistryStatus = "active" | "revoked";

export interface RegistryRecord {
  issuerDid: string;
  status: RegistryStatus;
}

export interface TrustedIssuer {
  did: string;
  name: string;
  country: string;
}

/** Fields a holder can choose to reveal when sharing. */
export type DisclosableField =
  "name" | "studentId" | "degree" | "field" | "graduationDate" | "honors" | "issuer";