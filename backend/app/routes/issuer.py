"""
Route for /issuer: the university behind the API key.

Used by the frontend's University space to show the university card
(name, DID, recognised or not, network).
"""

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.config import settings
from app.security import require_api_key
from app.services import blockchain, identity

router = APIRouter(prefix="/issuer", tags=["Issuer"])

# settings.NETWORK -> label shown in the frontend
NETWORK_LABELS = {"localhost": "Hardhat (local)", "sepolia": "Sepolia"}


class IssuerInfo(BaseModel):
    name: str
    address: str
    did: str
    trusted: bool
    network: str


@router.get(
    "",
    response_model=IssuerInfo,
    dependencies=[Depends(require_api_key)],
    summary="Get the university behind this API key (admin)",
)
def get_issuer():
    address = identity.get_university_account().address
    return IssuerInfo(
        name=blockchain.get_issuer_name(address) or "Unknown university",
        address=address,
        did=f"did:ethr:sepolia:{address}",
        trusted=blockchain.is_trusted_issuer(address),
        network=NETWORK_LABELS.get(settings.NETWORK, settings.NETWORK),
    )