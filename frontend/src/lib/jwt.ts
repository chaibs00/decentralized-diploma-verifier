/**
 * Reads the diploma fields from a JWT so the page can display them.
 * This does NOT verify anything: the backend checks the signature and the blockchain.
 */
export interface DiplomaClaims {
  issuerDid: string | null;
  holderDid: string | null;
  credentialId: string | null;
  name: string | null;
  degree: string | null;
  field: string | null;
  graduationYear: number | null;
  honors: string | null;
}

const str = (v: unknown) => (typeof v === "string" && v.length > 0 ? v : null);

function base64UrlDecode(part: string): string {
  const b64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** True when the text looks like a JWT (three base64url parts separated by dots). */
export function looksLikeJwt(text: string): boolean {
  return /^eyJ[\w-]*\.[\w-]+\.[\w-]+$/.test(text.trim());
}

export function decodeDiploma(jwt: string): DiplomaClaims | null {
  const payloadPart = jwt.trim().split(".")[1];
  if (!payloadPart) return null;
  try {
    const payload = JSON.parse(base64UrlDecode(payloadPart)) as Record<string, unknown>;
    const vc = (payload["vc"] ?? {}) as Record<string, unknown>;
    const s = (vc["credentialSubject"] ?? {}) as Record<string, unknown>;
    const year = s["graduationYear"];
    return {
      issuerDid: str(payload["iss"]),
      holderDid: str(payload["sub"]),
      credentialId: str(payload["jti"]),
      name: str(s["name"]),
      degree: str(s["degree"]),
      field: str(s["field"]),
      graduationYear: typeof year === "number" ? year : null,
      honors: str(s["honors"]),
    };
  } catch {
    return null;
  }
}