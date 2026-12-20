"""
Routes for /credentials: issue, list, download and revoke diplomas.

All routes use the real flows (VC + blockchain + MongoDB) from
app/services/diplomas.py. Errors are turned into HTTP responses by
app/errors.py. Admin routes accept the API key or a wallet sign-in
(see app/security.py).
"""

from fastapi import APIRouter, Depends, status

from app.models import (
    DiplomaCreate,
    DiplomaDownload,
    DiplomaResponse,
    DiplomaSummary,
    RevokeResponse,
)
from app.security import require_admin
from app.services import diplomas
from app.services.diplomas import DiplomaNotFound

router = APIRouter(prefix="/credentials", tags=["Credentials"])


@router.post(
    "",
    response_model=DiplomaResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
    summary="Issue a diploma (admin)",
)
def issue_diploma(data: DiplomaCreate):
    return diplomas.issue_diploma(data)


@router.get(
    "",
    response_model=list[DiplomaSummary],
    dependencies=[Depends(require_admin)],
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
        raise DiplomaNotFound()
    return record


@router.post(
    "/{diploma_id}/revoke",
    response_model=RevokeResponse,
    dependencies=[Depends(require_admin)],
    summary="Revoke a diploma (admin)",
)
def revoke_diploma(diploma_id: str):
    return diplomas.revoke_diploma(diploma_id)