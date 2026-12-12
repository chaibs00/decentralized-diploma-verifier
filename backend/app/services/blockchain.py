"""
Connection to the smart contracts.

Loads the contracts' ABI and addresses from DEPLOYMENTS_DIR
(written by blockchain/scripts/deploy.js), connects to the node at
RPC_URL, and exposes Python functions that call the contracts:
- reads (free): is_trusted_issuer, get_issuer_name, verify_diploma
- - transactions (signed with the university's key, cost gas): anchor_diploma, revoke_diploma
"""

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from web3 import Web3
from web3.exceptions import ContractLogicError

from app.config import settings
from app.services import identity

DEPLOYMENTS_DIR = Path(settings.DEPLOYMENTS_DIR)

# A bytes32 hash written as text: "0x" + 64 hex characters
HASH_PATTERN = re.compile(r"^0x[a-fA-F0-9]{64}$")

# How long to wait for a transaction to be included in a block
TX_TIMEOUT_SECONDS = 120

# Connection to the blockchain node (nothing is sent until the first call)
w3 = Web3(Web3.HTTPProvider(settings.RPC_URL, request_kwargs={"timeout": 10}))


# ---------- Errors ----------

class BlockchainUnavailable(Exception):
    """The blockchain node can't be reached."""


class ContractsNotDeployed(Exception):
    """The contracts have no code on the current chain (forgot to deploy?)."""


class ContractRejected(Exception):
    """The contract refused the transaction (require failed).

    `reason` is the contract's message, e.g. "Already anchored".
    """

    def __init__(self, reason: str):
        super().__init__(reason)
        self.reason = reason


class TransactionFailed(Exception):
    """The transaction was sent but failed in the block."""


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
    if len(w3.eth.get_code(address)) == 0:
        raise ContractsNotDeployed(
            f"{name} is not deployed on this chain. Run blockchain/scripts/deploy.js"
        )
    return w3.eth.contract(address=address, abi=abi)


def _check_connection() -> None:
    if not w3.is_connected():
        raise BlockchainUnavailable(f"Cannot reach the blockchain at {settings.RPC_URL}")


# ---------- Hash ----------

def compute_hash(jwt: str) -> str:
    """keccak256 of the JWT text (UTF-8), as '0x' + 64 hex characters."""
    return Web3.to_hex(Web3.keccak(text=jwt))


# ---------- Read functions ----------

def get_status() -> dict:
    """Connection info, and whether the contracts are deployed on this chain."""
    _check_connection()
    deployment = get_deployment()

    contracts = {}
    for name in ("IssuerRegistry", "DiplomaRegistry"):
        address = Web3.to_checksum_address(deployment[name])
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


# ---------- Transactions ----------

def _revert_reason(error: ContractLogicError) -> str:
    """Extract the contract's message, e.g. 'Already anchored'."""
    message = getattr(error, "message", None) or str(error)
    return message.replace("execution reverted:", "").strip()


def _send_transaction(function_call) -> str:
    """Simulate, sign, send and wait for a contract transaction. Returns the tx hash."""
    account = identity.get_university_account()

    # 1. Simulate first: if the contract would refuse, stop here (no gas spent)
    try:
        function_call.call({"from": account.address})
    except ContractLogicError as e:
        raise ContractRejected(_revert_reason(e))

    # 2. Build: Web3.py fills in the gas, fees and chain id
    tx = function_call.build_transaction({
        "from": account.address,
        "nonce": w3.eth.get_transaction_count(account.address, "pending"),
    })

    # 3. Sign with the university's key, 4. send
    signed = account.sign_transaction(tx)
    tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)

    # 5. Wait until it's in a block, and check it succeeded
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=TX_TIMEOUT_SECONDS)
    if receipt.status != 1:
        raise TransactionFailed(f"Transaction {Web3.to_hex(tx_hash)} failed")

    return Web3.to_hex(tx_hash)


def anchor_diploma(diploma_hash: str) -> str:
    """DiplomaRegistry.anchorDiploma(hash), signed by the university. Returns the tx hash."""
    _check_connection()
    registry = _get_contract("DiplomaRegistry")
    return _send_transaction(
        registry.functions.anchorDiploma(Web3.to_bytes(hexstr=diploma_hash))
    )

def revoke_diploma(diploma_hash: str) -> str:
    """DiplomaRegistry.revokeDiploma(hash), signed by the university. Returns the tx hash."""
    _check_connection()
    registry = _get_contract("DiplomaRegistry")
    return _send_transaction(
        registry.functions.revokeDiploma(Web3.to_bytes(hexstr=diploma_hash))
    )