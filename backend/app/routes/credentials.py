"""
Routes for /credentials: issue, list, download and revoke diplomas.

Phase 4 (mock): the routes use app/mock_data.py instead of MongoDB and
the blockchain. Their paths, inputs and outputs are already the final ones.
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

router = APIRouter(prefix="/credentials", tags=["Credentials"])


def _get_or_404(diploma_id: str) -> dict:
    record = mock_data.get_diploma(diploma_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Diploma not found")
    return record


@router.post(
    "",
    response_model=DiplomaResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_api_key)],
    summary="Issue a diploma (admin)",
)
def issue_diploma(data: DiplomaCreate):
    return mock_data.create_diploma(data)


@router.get(
    "",
    response_model=list[DiplomaSummary],
    dependencies=[Depends(require_api_key)],
    summary="List all diplomas (admin)",
)
def list_diplomas():
    return mock_data.list_diplomas()


@router.get(
    "/{diploma_id}",
    response_model=DiplomaDownload,
    summary="Download a diploma (public)",
)
def download_diploma(diploma_id: str):
    return _get_or_404(diploma_id)


@router.post(
    "/{diploma_id}/revoke",
    response_model=RevokeResponse,
    dependencies=[Depends(require_api_key)],
    summary="Revoke a diploma (admin)",
)
def revoke_diploma(diploma_id: str):
    record = _get_or_404(diploma_id)
    if record["status"] == "revoked":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Diploma already revoked")
    return mock_data.revoke_diploma(diploma_id)