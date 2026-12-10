"""
Route for /verify: check a diploma (optional, Way 2).

Phase 4 (mock): a JWT is "valid" if it belongs to a diploma in
app/mock_data.py, "revoked" if that diploma was revoked, and "invalid"
otherwise. The real version will check the signature and the blockchain.
"""

from fastapi import APIRouter

from app import mock_data
from app.models import IssuerInfo, VerifyChecks, VerifyRequest, VerifyResponse

router = APIRouter(tags=["Verification"])


@router.post("/verify", response_model=VerifyResponse, summary="Verify a diploma (public)")
def verify_diploma(body: VerifyRequest):
    record = mock_data.find_by_jwt(body.jwt)

    if record is None:
        return VerifyResponse(
            result="invalid",
            checks=VerifyChecks(signature=False, onChain=False, trustedIssuer=False, notRevoked=False),
        )

    revoked = record["status"] == "revoked"
    return VerifyResponse(
        result="revoked" if revoked else "valid",
        checks=VerifyChecks(signature=True, onChain=True, trustedIssuer=True, notRevoked=not revoked),
        issuer=IssuerInfo(**mock_data.MOCK_UNIVERSITY),
        issuedAt=record["issuedAt"],
    )