"""
The university's identity, derived from UNIVERSITY_PRIVATE_KEY.

From the private key we compute the university's Ethereum address,
and from the address its DID (did:ethr:sepolia:<address>).
The private key itself never leaves this module and the signing code.
"""

from eth_account import Account
from eth_account.signers.local import LocalAccount
from web3 import Web3
from typing import Optional
from app.config import settings

# DID method agreed by the team (see backend design)
DID_PREFIX = "did:ethr:sepolia:"


class IdentityNotConfigured(Exception):
    """UNIVERSITY_PRIVATE_KEY is missing from backend/.env."""


def get_university_account() -> LocalAccount:
    """The university's account (address + key), built from the private key."""
    if not settings.UNIVERSITY_PRIVATE_KEY:
        raise IdentityNotConfigured("UNIVERSITY_PRIVATE_KEY is empty in backend/.env")
    return Account.from_key(settings.UNIVERSITY_PRIVATE_KEY)


def get_university_address() -> str:
    return get_university_account().address


def did_from_address(address: str) -> str:
    """Turn an Ethereum address into a DID: did:ethr:sepolia:<address>."""
    return DID_PREFIX + Web3.to_checksum_address(address)


def get_university_did() -> str:
    return did_from_address(get_university_address())


def address_from_did(did: str) -> Optional[str]:
    """did:ethr:sepolia:<address> → <address>, or None if it isn't a valid DID of ours."""
    if not isinstance(did, str) or not did.startswith(DID_PREFIX):
        return None
    candidate = did[len(DID_PREFIX):]
    return Web3.to_checksum_address(candidate) if Web3.is_address(candidate) else None