import type {
  RegistryRecord,
  TrustedIssuer,
  VerifiableCredential,
} from "@/types/credential";

/**
 * Demo data only. Institutions, people, DIDs and proofs are fictional.
 * `proofValue` is a placeholder and is NOT a real signature.
 */
export const DEMO_WALLET_ADDRESS = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
export const DEMO_PROOF_PLACEHOLDER = "DEMO-PLACEHOLDER-NOT-A-REAL-SIGNATURE";

const ATLAS = "did:ethr:sepolia:0x2B5AD5c4795c026514f8317c7a215E218DcCD6cF";
const MERIDIAN = "did:ethr:sepolia:0x6813Eb9362372EEF6200f3b1dbC3f819671cBA69";
const HOLDER = `did:ethr:sepolia:${DEMO_WALLET_ADDRESS}`;

export const trustedIssuers: Record<string, TrustedIssuer> = {
  [ATLAS]: { did: ATLAS, name: "Atlas Institute of Technology", country: "MA" },
  [MERIDIAN]: { did: MERIDIAN, name: "Meridian University", country: "FR" },
};

function makeCredential(input: {
  serial: string;
  issuerDid: string;
  issuanceDate: string;
  degreeType: string;
  degreeName: string;
  field: string;
  honors: string;
}): VerifiableCredential {
  const issuer = trustedIssuers[input.issuerDid];
  return {
    "@context": [
      "https://www.w3.org/2018/credentials/v1",
      "https://www.w3.org/2018/credentials/examples/v1",
    ],
    id: `urn:diplomachain:credential:${input.serial}`,
    type: ["VerifiableCredential", "UniversityDegreeCredential"],
    issuer: { id: input.issuerDid, name: issuer?.name ?? "Unknown issuer" },
    issuanceDate: input.issuanceDate,
    credentialSubject: {
      id: HOLDER,
      name: "Yasmine Benali",
      studentId: `STU-${input.serial}`,
      degree: { type: input.degreeType, name: input.degreeName, field: input.field },
      graduationDate: input.issuanceDate.slice(0, 10),
      honors: input.honors,
    },
    credentialStatus: {
      id: `https://registry.diplomachain.example/status/${input.serial}`,
      type: "DemoRevocationRegistry",
    },
    proof: {
      type: "EcdsaSecp256k1Signature2019",
      created: input.issuanceDate,
      verificationMethod: `${input.issuerDid}#controller`,
      proofValue: DEMO_PROOF_PLACEHOLDER,
    },
  };
}

export const mockCredentials: VerifiableCredential[] = [
  makeCredential({
    serial: "2025-0142",
    issuerDid: ATLAS,
    issuanceDate: "2025-07-04T10:00:00Z",
    degreeType: "MasterDegree",
    degreeName: "Master of Science",
    field: "Computer Science & Distributed Systems",
    honors: "With highest honours",
  }),
  makeCredential({
    serial: "2023-0871",
    issuerDid: ATLAS,
    issuanceDate: "2023-06-28T10:00:00Z",
    degreeType: "BachelorDegree",
    degreeName: "Bachelor of Science",
    field: "Software Engineering",
    honors: "With honours",
  }),
  makeCredential({
    serial: "2024-0319",
    issuerDid: MERIDIAN,
    issuanceDate: "2024-02-15T10:00:00Z",
    degreeType: "Certificate",
    degreeName: "Professional Certificate",
    field: "Applied Cryptography",
    honors: "Pass",
  }),
];

/** Stand-in for the on-chain registry a real integration would read. */
export const mockRegistry: Record<string, RegistryRecord> = {
  "urn:diplomachain:credential:2025-0142": { issuerDid: ATLAS, status: "active" },
  "urn:diplomachain:credential:2023-0871": { issuerDid: ATLAS, status: "active" },
  "urn:diplomachain:credential:2024-0319": { issuerDid: MERIDIAN, status: "revoked" },
};

/** A credential from an issuer that is not in the demo registry. */
export const unknownIssuerSample: VerifiableCredential = {
  ...makeCredential({
    serial: "2022-9999",
    issuerDid: ATLAS,
    issuanceDate: "2022-09-01T10:00:00Z",
    degreeType: "DoctorateDegree",
    degreeName: "Doctor of Philosophy",
    field: "Economics",
    honors: "—",
  }),
  issuer: {
    id: "did:ethr:sepolia:0x000000000000000000000000000000000000dEaD",
    name: "Unlisted Online Academy",
  },
};
