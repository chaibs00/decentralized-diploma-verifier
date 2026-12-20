"""
The diploma flows, combining the VC, the blockchain and the database.

issue_diploma follows Flow 1: build + sign the VC → hash → anchor → save.
revoke_diploma follows Flow 3: find → check status → revoke on-chain → update.
In both, the database is updated only after the blockchain step succeeds.
"""

from datetime import datetime, timezone
from typing import Optional

from web3 import Web3

from app import db
from app.models import DiplomaCreate
from app.services import blockchain, vc


class DiplomaNotFound(Exception):
    """No diploma with this id in the database."""


class DiplomaAlreadyRevoked(Exception):
    """The diploma is already revoked."""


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


def list_student_diplomas(student_address: str) -> list[dict]:
    """Diplomas of one graduate. MetaMask sends the address in lowercase, so normalize it first."""
    return db.list_by_student(Web3.to_checksum_address(student_address))


def get_diploma(credential_id: str) -> Optional[dict]:
    return db.get_credential(credential_id)


def revoke_diploma(credential_id: str) -> dict:
    """Revoke a diploma: on-chain first, then in the database. Returns the updated record."""
    # 1. Find the record
    record = db.get_credential(credential_id)
    if record is None:
        raise DiplomaNotFound()

    # 2. Check its status
    if record["status"] == "revoked":
        raise DiplomaAlreadyRevoked()

    # 3. Revoke on-chain (transaction, signed by the university)
    revoke_tx_hash = blockchain.revoke_diploma(record["hash"])

    # 4. Update the record, only now that the revocation succeeded
    return db.mark_revoked(credential_id, datetime.now(timezone.utc), revoke_tx_hash)