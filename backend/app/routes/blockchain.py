"""
Development routes to check the connection to the smart contracts.

Read-only: they only call view functions of the contracts.
Useful to debug the setup (is the node up? are the contracts deployed?).
"""

from fastapi import APIRouter, HTTPException, status
from web3 import Web3

from app.services import blockchain
from app.services.blockchain import HASH_PATTERN, BlockchainUnavailable

router = APIRouter(prefix="/blockchain", tags=["Blockchain (dev)"])


def _unavailable(error: BlockchainUnavailable) -> HTTPException:
    return HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(error))


@router.get("/status", summary="Connection and contracts status")
def get_status():
    try:
        return blockchain.get_status()
    except BlockchainUnavailable as e:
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
    except BlockchainUnavailable as e:
        raise _unavailable(e)


@router.get("/diplomas/{diploma_hash}", summary="Read a diploma's record on-chain")
def get_diploma(diploma_hash: str):
    if not HASH_PATTERN.match(diploma_hash):
        raise HTTPException(status_code=422, detail="Invalid hash: expected 0x + 64 hex characters")
    try:
        return blockchain.verify_diploma(diploma_hash)
    except BlockchainUnavailable as e:
        raise _unavailable(e)