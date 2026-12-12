"""
Route for /verify: check a diploma (optional, Way 2).

Runs the 4 checks (signature, hash on-chain, trusted issuer, not revoked)
with app/services/verification.py. An invalid diploma is not an error:
the answer is 200 with "result": "invalid".
"""

from fastapi import APIRouter

from app.models import VerifyRequest, VerifyResponse
from app.services import verification

router = APIRouter(tags=["Verification"])


@router.post("/verify", response_model=VerifyResponse, summary="Verify a diploma (public)")
def verify_diploma(body: VerifyRequest):
    return verification.verify(body.jwt)