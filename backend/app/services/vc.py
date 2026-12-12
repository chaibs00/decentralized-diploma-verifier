"""
Build, sign and check Verifiable Credentials (VC-JWT format).

A diploma is a W3C Verifiable Credential (v1), signed by the university
as a JWT with ES256K (secp256k1, the same curve as Ethereum):
    header.payload.signature   (each part base64url-encoded)

Signing uses the university's private key (eth_keys). Checking recovers
the signer's address from the signature and compares it with the
address in the issuer's DID, so no public key needs to be shared.
"""

import base64
import json
import uuid
from datetime import datetime, timezone
from hashlib import sha256
from typing import Optional

from eth_keys import keys
from eth_keys.exceptions import BadSignature, ValidationError
from web3 import Web3

from app.models import DiplomaCreate
from app.services import identity

VC_CONTEXT = "https://www.w3.org/2018/credentials/v1"
VC_TYPE = ["VerifiableCredential", "DiplomaCredential"]
JWT_HEADER = {"alg": "ES256K", "typ": "JWT"}

# Order of the secp256k1 curve, used to put signatures in "low-S" form
SECP256K1_N = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141


class InvalidJWT(Exception):
    """The text is not a well-formed ES256K JWT."""


# ---------- Encoding helpers ----------

def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def _json_bytes(obj: dict) -> bytes:
    # Compact JSON (no spaces), so the same data always gives the same text
    return json.dumps(obj, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


# ---------- Building and signing ----------

def build_payload(data: DiplomaCreate, issued_at: Optional[datetime] = None) -> dict:
    """Build the JWT payload of a diploma VC (not signed yet)."""
    issued_at = issued_at or datetime.now(timezone.utc)
    timestamp = int(issued_at.timestamp())

    subject = {
        "name": data.name,
        "degree": data.degree,
        "field": data.field,
        "graduationYear": data.graduationYear,
    }
    if data.honors:
        subject["honors"] = data.honors

    return {
        "iss": identity.get_university_did(),
        "sub": identity.did_from_address(data.studentAddress),
        "nbf": timestamp,
        "iat": timestamp,
        "jti": f"urn:uuid:{uuid.uuid4()}",
        "vc": {
            "@context": [VC_CONTEXT],
            "type": VC_TYPE,
            "credentialSubject": subject,
        },
    }


def sign_payload(payload: dict) -> str:
    """Sign a payload with the university's key and return the JWT."""
    signing_input = (
        _b64url_encode(_json_bytes(JWT_HEADER)) + "." + _b64url_encode(_json_bytes(payload))
    )
    msg_hash = sha256(signing_input.encode("ascii")).digest()

    private_key = keys.PrivateKey(bytes(identity.get_university_account().key))
    signature = private_key.sign_msg_hash(msg_hash)

    r, s = signature.r, signature.s
    if s > SECP256K1_N // 2:
        s = SECP256K1_N - s  # low-S form, required by JavaScript libraries

    raw_signature = r.to_bytes(32, "big") + s.to_bytes(32, "big")
    return signing_input + "." + _b64url_encode(raw_signature)


def issue_vc(data: DiplomaCreate) -> tuple[str, dict]:
    """Build and sign a diploma. Returns (jwt, payload)."""
    payload = build_payload(data)
    return sign_payload(payload), payload


# ---------- Reading and checking ----------

def decode_jwt(jwt: str) -> tuple[dict, dict, bytes, str]:
    """Split a JWT without checking it. Returns (header, payload, signature, signing_input)."""
    parts = jwt.split(".")
    if len(parts) != 3:
        raise InvalidJWT("A JWT must have 3 parts separated by dots")
    try:
        header = json.loads(_b64url_decode(parts[0]))
        payload = json.loads(_b64url_decode(parts[1]))
        signature = _b64url_decode(parts[2])
    except ValueError as e:
        raise InvalidJWT(f"Cannot decode the JWT: {e}")

    if header.get("alg") != "ES256K" or len(signature) != 64:
        raise InvalidJWT("Only ES256K JWTs with a 64-byte signature are supported")

    return header, payload, signature, parts[0] + "." + parts[1]


def recover_signers(jwt: str) -> list[str]:
    """The addresses that could have produced this signature (one per recovery id)."""
    _, _, signature, signing_input = decode_jwt(jwt)
    msg_hash = sha256(signing_input.encode("ascii")).digest()
    r = int.from_bytes(signature[:32], "big")
    s = int.from_bytes(signature[32:], "big")

    addresses = []
    for v in (0, 1):
        try:
            public_key = keys.Signature(vrs=(v, r, s)).recover_public_key_from_msg_hash(msg_hash)
            addresses.append(public_key.to_checksum_address())
        except (BadSignature, ValidationError):
            pass
    return addresses


def verify_signature(jwt: str) -> bool:
    """True if the JWT was signed by the address in its issuer DID (iss)."""
    try:
        _, payload, _, _ = decode_jwt(jwt)
    except InvalidJWT:
        return False

    issuer = payload.get("iss", "")
    if not issuer.startswith(identity.DID_PREFIX):
        return False
    try:
        issuer_address = Web3.to_checksum_address(issuer[len(identity.DID_PREFIX):])
    except ValueError:
        return False

    return issuer_address in recover_signers(jwt)


def to_full_vc(payload: dict) -> dict:
    """Turn a JWT payload back into the full W3C VC (for display)."""
    vc = dict(payload["vc"])
    vc["issuer"] = payload["iss"]
    vc["issuanceDate"] = datetime.fromtimestamp(payload["nbf"], tz=timezone.utc).isoformat()
    vc["credentialSubject"] = {"id": payload["sub"], **payload["vc"]["credentialSubject"]}
    return vc