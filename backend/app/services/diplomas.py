"""
The diploma flows, combining the VC, the blockchain and the database.

issue_diploma follows Flow 1 of the design:
validate (done by Pydantic) → build + sign the VC → hash → anchor on-chain → save.
The record is saved only after the anchoring succeeds.
"""

from datetime import datetime, timezone
from typing import Optional

from app import db
from app.models import DiplomaCreate
from app.services import blockchain, vc


def issue_diploma(data: DiplomaCreate) -> dict:
    """Issue a diploma: sign, anchor, save. Returns the saved record."""
    # 0. Check the database first, so we never spend gas if we can't save
    db.ping()

    # 1. Build and sign the VC
    jwt, payload = vc.issue_vc(data)

    # 2. Hash the JWT
    diploma_hash = blockchain.compute_hash(jwt)

    # 3. Anchor the hash on-chain (transaction, signed by the university)
    tx_hash = blockchain.anchor_diploma(diploma_hash)

    # 4. Save the record, only now that the anchoring succeeded
    record = {
        **data.model_dump(),
        "studentDid": payload["sub"],
        "jwt": jwt,
        "hash": diploma_hash,
        "txHash": tx_hash,
        "status": "valid",
        "issuedAt": datetime.fromtimestamp(payload["iat"], tz=timezone.utc),
        "revokedAt": None,
        "revokeTxHash": None,
    }
    return db.save_credential(record)


def list_diplomas() -> list[dict]:
    return db.list_credentials()


def get_diploma(credential_id: str) -> Optional[dict]:
    return db.get_credential(credential_id)