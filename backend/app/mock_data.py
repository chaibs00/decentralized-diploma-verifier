"""
Fake in-memory data store used by the mock API (Phase 4).

Acts like a tiny database: it starts with one diploma and lets the routes
add, list, read and revoke diplomas. The JWT, hash and transaction hashes
are random strings with the right shape, not real values.
Data resets every time the server restarts.
Replaced by MongoDB and the blockchain in later phases.
"""

import secrets
from datetime import datetime, timezone
from typing import Optional

from app.models import DiplomaCreate

# Fake university used by the mock /verify route
MOCK_UNIVERSITY = {
    "address": "0x1234567890abcdef1234567890abcdef12345678",
    "name": "ENSA",
}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _fake_id() -> str:
    # 24 hex characters, same length as a MongoDB ObjectId
    return secrets.token_hex(12)


def _fake_hash() -> str:
    # "0x" + 64 hex characters, same shape as a keccak256 hash or a tx hash
    return "0x" + secrets.token_hex(32)


def _fake_jwt() -> str:
    # Looks like a JWT (3 parts separated by dots), but it is not signed
    return "eyJhbGciOiJFUzI1NksifQ.mock." + secrets.token_urlsafe(32)


# The fake "database": diploma id -> diploma record
DIPLOMAS: dict[str, dict] = {}


def create_diploma(data: DiplomaCreate) -> dict:
    """Add a new fake diploma and return its record."""
    diploma_id = _fake_id()
    record = {
        "id": diploma_id,
        **data.model_dump(),
        "studentDid": f"did:ethr:sepolia:{data.studentAddress}",
        "jwt": _fake_jwt(),
        "hash": _fake_hash(),
        "txHash": _fake_hash(),
        "status": "valid",
        "issuedAt": _now(),
        "revokedAt": None,
        "revokeTxHash": None,
    }
    DIPLOMAS[diploma_id] = record
    return record


def list_diplomas() -> list[dict]:
    """Return all diplomas, newest first."""
    return sorted(DIPLOMAS.values(), key=lambda d: d["issuedAt"], reverse=True)


def get_diploma(diploma_id: str) -> Optional[dict]:
    """Return one diploma, or None if the id doesn't exist."""
    return DIPLOMAS.get(diploma_id)


def revoke_diploma(diploma_id: str) -> dict:
    """Mark a diploma as revoked and return its updated record."""
    record = DIPLOMAS[diploma_id]
    record["status"] = "revoked"
    record["revokedAt"] = _now()
    record["revokeTxHash"] = _fake_hash()
    return record

def find_by_jwt(jwt: str) -> Optional[dict]:
    """Return the diploma with this JWT, or None if no diploma matches."""
    for record in DIPLOMAS.values():
        if record["jwt"] == jwt:
            return record
    return None


# Start with one example diploma, so the list is never empty
create_diploma(
    DiplomaCreate(
        name="Sara Alami",
        studentAddress="0x8ba1f109551bD432803012645Ac136ddd64DBA72",
        degree="Engineering degree",
        field="Computer Engineering",
        honors="Good",
        graduationYear=2026,
    )
)