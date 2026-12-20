/** Calls to the FastAPI backend. Base URL: VITE_API_URL, else http://localhost:8000. */
const API_URL: string = import.meta.env["VITE_API_URL"] ?? "http://localhost:8000";

export type VerifyResult = "valid" | "invalid" | "revoked";

export interface VerifyResponse {
  result: VerifyResult;
  checks: {
    signature: boolean;
    onChain: boolean;
    trustedIssuer: boolean;
    notRevoked: boolean;
  };
  issuer: { address: string; name: string } | null;
  issuedAt: string | null;
  /** Who checked: the browser directly on Ethereum, or the backend (fallback). */
  via?: "blockchain" | "backend";
}

export interface CredentialDownload {
  id: string;
  jwt: string;
  status: string;
}

/** status 0 = the backend could not be reached. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init.headers },
    });
  } catch {
    throw new ApiError("network", 0);
  }
  const body = (await res.json().catch(() => null)) as { detail?: unknown } | null;
  if (!res.ok) {
    const detail = body?.detail;
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail) // FastAPI 422: a list of field errors
          ? detail.map((d) => (d as { msg?: string }).msg ?? "").join("; ")
          : `HTTP ${res.status}`;
    throw new ApiError(message, res.status);
  }
  return body as T;
}

export const api = {
  verify: (jwt: string) =>
    request<VerifyResponse>("/verify", { method: "POST", body: JSON.stringify({ jwt }) }),
  getCredential: (id: string) =>
    request<CredentialDownload>(`/credentials/${encodeURIComponent(id)}`),
  /** GET /holders/{address}/credentials: the diplomas issued to a wallet address (public). */
  holderCredentials: (address: string) =>
    request<CredentialSummary[]>(`/holders/${encodeURIComponent(address)}/credentials`),
};

// ---------- University (admin) endpoints ----------
// `auth` is either the API key (sent as X-API-Key) or "Bearer <token>" after a MetaMask sign-in.

export type CredentialStatus = "valid" | "revoked";

/** One row of GET /credentials (the JWT is not included in the list). */
export interface CredentialSummary {
  id: string;
  name: string;
  degree: string;
  field?: string;
  graduationYear: number;
  status: CredentialStatus;
  issuedAt: string;
  txHash?: string;
}

export interface IssueRequest {
  name: string;
  studentAddress: string;
  degree: string;
  field: string;
  honors?: string;
  graduationYear: number;
}

export interface IssueResponse extends CredentialSummary {
  jwt: string;
  hash: string;
  txHash: string;
}

export interface RevokeResponse {
  id: string;
  status: CredentialStatus;
  revokedAt: string;
  revokeTxHash: string;
}

/** GET /issuer: who is logged in (the university behind this API key). */
export interface IssuerInfo {
  name: string;
  address: string;
  did: string;
  trusted: boolean;
  network?: string;
}

const withKey = (auth: string): RequestInit => ({
  headers: auth.startsWith("Bearer ") ? { Authorization: auth } : { "X-API-Key": auth },
});

/** University sign-in with MetaMask: get a message, sign it, exchange it for a session token. */
export interface LoginResponse {
  token: string;
  address: string;
  expiresAt: string;
}

export const authApi = {
  nonce: (address: string) =>
    request<{ message: string }>(`/auth/nonce?address=${encodeURIComponent(address)}`),
  login: (address: string, signature: string) =>
    request<LoginResponse>("/auth/login", { method: "POST", body: JSON.stringify({ address, signature }) }),
};

export const adminApi = {
  list: (apiKey: string) => request<CredentialSummary[]>("/credentials", withKey(apiKey)),
  issuer: (apiKey: string) => request<IssuerInfo>("/issuer", withKey(apiKey)),
  issue: (apiKey: string, body: IssueRequest) =>
    request<IssueResponse>("/credentials", {
      ...withKey(apiKey),
      method: "POST",
      body: JSON.stringify(body),
    }),
  revoke: (apiKey: string, id: string) =>
    request<RevokeResponse>(`/credentials/${encodeURIComponent(id)}/revoke`, {
      ...withKey(apiKey),
      method: "POST",
    }),
};