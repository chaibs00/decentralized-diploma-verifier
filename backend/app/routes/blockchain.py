"""
Development routes to check the connection to the smart contracts.

Read-only: they only call view functions of the contracts.
Useful to debug the setup (is the node up? are the contracts deployed?
is the university registered?).
"""

from fastapi import APIRouter, HTTPException, status
from web3 import Web3

from app.services import blockchain, identity
from app.services.blockchain import (
    HASH_PATTERN,
    BlockchainUnavailable,
    ContractsNotDeployed,
)
from app.services.identity import IdentityNotConfigured

router = APIRouter(prefix="/blockchain", tags=["Blockchain (dev)"])

# Errors that mean "the blockchain side isn't ready" → 503
BLOCKCHAIN_ERRORS = (BlockchainUnavailable, ContractsNotDeployed)


def _unavailable(error: Exception) -> HTTPException:
    return HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(error))


@router.get("/status", summary="Connection and contracts status")
def get_status():
    try:
        return blockchain.get_status()
    except BLOCKCHAIN_ERRORS as e:
        raise _unavailable(e)


@router.get("/issuers/{address}", summary="Is this address a trusted university?")
def get_issuer(address: str):
    if not Web3.is_address(address):
        raise HTTPException(status_code=422, detail="Invalid Ethereum address")
    try:
        return {
            "address": Web3.to_checksum_address(address),
            "trusted": blockchain.is_trusted_issuer(address),
            "name": blockchain.get_issuer_name(address) or None,
        }
    except BLOCKCHAIN_ERRORS as e:
        raise _unavailable(e)


@router.get("/diplomas/{diploma_hash}", summary="Read a diploma's record on-chain")
def get_diploma(diploma_hash: str):
    if not HASH_PATTERN.match(diploma_hash):
        raise HTTPException(status_code=422, detail="Invalid hash: expected 0x + 64 hex characters")
    try:
        return blockchain.verify_diploma(diploma_hash)
    except BLOCKCHAIN_ERRORS as e:
        raise _unavailable(e)


@router.get("/university", summary="The university's identity and on-chain status")
def get_university():
    try:
        address = identity.get_university_address()
        return {
            "address": address,
            "did": identity.get_university_did(),
            "trusted": blockchain.is_trusted_issuer(address),
            "name": blockchain.get_issuer_name(address) or None,
            "balanceEth": float(
                blockchain.w3.from_wei(blockchain.w3.eth.get_balance(address), "ether")
            ),
        }
    except IdentityNotConfigured as e:
        raise HTTPException(status_code=500, detail=str(e))
    except BLOCKCHAIN_ERRORS as e:
        raise _unavailable(e)