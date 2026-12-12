"""
Connection to the smart contracts (read-only for now).

Loads the contracts' ABI and addresses from DEPLOYMENTS_DIR
(written by blockchain/scripts/deploy.js), connects to the node at
RPC_URL, and exposes Python functions that call the contracts.

Writing functions (anchorDiploma, revokeDiploma) come in later phases.
"""

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from web3 import Web3

from app.config import settings

DEPLOYMENTS_DIR = Path(settings.DEPLOYMENTS_DIR)

# A bytes32 hash written as text: "0x" + 64 hex characters
HASH_PATTERN = re.compile(r"^0x[a-fA-F0-9]{64}$")

# Connection to the blockchain node (nothing is sent until the first call)
w3 = Web3(Web3.HTTPProvider(settings.RPC_URL, request_kwargs={"timeout": 10}))


class BlockchainUnavailable(Exception):
    """The blockchain node can't be reached."""

class ContractsNotDeployed(Exception):
    """The contracts have no code on the current chain (forgot to deploy?)."""


# ---------- Loading the deployment files ----------

def _load_json(path: Path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def get_deployment() -> dict:
    """Read <network>.json: chain id and contract addresses."""
    return _load_json(DEPLOYMENTS_DIR / f"{settings.NETWORK}.json")


def _get_contract(name: str):
    """Build a Web3 contract object from its ABI file and its address."""
    abi = _load_json(DEPLOYMENTS_DIR / "abi" / f"{name}.json")
    address = Web3.to_checksum_address(get_deployment()[name])
    return w3.eth.contract(address=address, abi=abi)


def _check_connection() -> None:
    if not w3.is_connected():
        raise BlockchainUnavailable(f"Cannot reach the blockchain at {settings.RPC_URL}")


# ---------- Read functions ----------

def get_status() -> dict:
    """Connection info, and whether the contracts are deployed on this chain."""
    _check_connection()
    deployment = get_deployment()

    contracts = {}
    for name in ("IssuerRegistry", "DiplomaRegistry"):
        address = Web3.to_checksum_address(deployment[name])
        # An address with no code means the contract isn't deployed on this chain
        contracts[name] = {
            "address": address,
            "deployed": len(w3.eth.get_code(address)) > 0,
        }

    return {
        "connected": True,
        "network": settings.NETWORK,
        "chainId": w3.eth.chain_id,
        "blockNumber": w3.eth.block_number,
        "contracts": contracts,
    }


def is_trusted_issuer(address: str) -> bool:
    """IssuerRegistry.isTrustedIssuer(address)"""
    _check_connection()
    registry = _get_contract("IssuerRegistry")
    return registry.functions.isTrustedIssuer(Web3.to_checksum_address(address)).call()


def get_issuer_name(address: str) -> str:
    """IssuerRegistry.getIssuerName(address). Empty string if unknown."""
    _check_connection()
    registry = _get_contract("IssuerRegistry")
    return registry.functions.getIssuerName(Web3.to_checksum_address(address)).call()


def verify_diploma(diploma_hash: str) -> dict:
    """DiplomaRegistry.verifyDiploma(hash). The hash is '0x' + 64 hex characters."""
    _check_connection()
    registry = _get_contract("DiplomaRegistry")
    exists, issuer, issued_at, revoked = registry.functions.verifyDiploma(
        Web3.to_bytes(hexstr=diploma_hash)
    ).call()

    issued_at_date: Optional[datetime] = (
        datetime.fromtimestamp(issued_at, tz=timezone.utc) if exists else None
    )
    return {
        "exists": exists,
        "issuer": issuer if exists else None,
        "issuedAt": issued_at_date,
        "revoked": revoked,
    }

