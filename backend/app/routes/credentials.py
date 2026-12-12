"""
Routes for /credentials: issue, list, download and revoke diplomas.

Phase 11: issue, list and download are real (VC + blockchain + MongoDB).
Revoke still uses app/mock_data.py until Phase 12.
Errors are turned into HTTP responses by app/errors.py.
"""

from fastapi import APIRouter, Depends, HTTPException, status

from app import mock_data
from app.models import (
    DiplomaCreate,
    DiplomaDownload,
    DiplomaResponse,
    DiplomaSummary,
    RevokeResponse,
)
from app.security import require_api_key
from app.services import diplomas

router = APIRouter(prefix="/credentials", tags=["Credentials"])


def _not_found() -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Diploma not found")


@router.post(
    "",
    response_model=DiplomaResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_api_key)],
    summary="Issue a diploma (admin)",
)
def issue_diploma(data: DiplomaCreate):
    return diplomas.issue_diploma(data)


@router.get(
    "",
    response_model=list[DiplomaSummary],
    dependencies=[Depends(require_api_key)],
    summary="List all diplomas (admin)",
)
def list_diplomas():
    return diplomas.list_diplomas()


@router.get(
    "/{diploma_id}",
    response_model=DiplomaDownload,
    summary="Download a diploma (public)",
)
def download_diploma(diploma_id: str):
    record = diplomas.get_diploma(diploma_id)
    if record is None:
        raise _not_found()
    return record


# ---------- Still mock (Phase 12) ----------

@router.post(
    "/{diploma_id}/revoke",
    response_model=RevokeResponse,
    dependencies=[Depends(require_api_key)],
    summary="Revoke a diploma (admin) — mock until Phase 12",
)
def revoke_diploma(diploma_id: str):
    record = mock_data.get_diploma(diploma_id)
    if record is None:
        raise _not_found()
    if record["status"] == "revoked":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Diploma already revoked")
    return mock_data.revoke_diploma(diploma_id)