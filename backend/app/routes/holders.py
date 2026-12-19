"""
Routes for /holders: what a graduate (holder) sees with their wallet.

GET /holders/{address}/credentials lists the diplomas issued to a wallet
address. Public: used by the Espace diplômé once MetaMask is connected.
"""

from fastapi import APIRouter, Path

from app.models import DiplomaSummary
from app.models.diploma import ETH_ADDRESS_PATTERN
from app.services import diplomas

router = APIRouter(prefix="/holders", tags=["Holders"])


@router.get(
    "/{address}/credentials",
    response_model=list[DiplomaSummary],
    summary="List a graduate's diplomas (public)",
)
def list_holder_diplomas(address: str = Path(pattern=ETH_ADDRESS_PATTERN)):
    return diplomas.list_student_diplomas(address)