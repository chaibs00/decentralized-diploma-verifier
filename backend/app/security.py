"""
API key check for the admin endpoints.

Admin routes add `dependencies=[Depends(require_api_key)]`. The request
must then send the header `X-API-Key` with the value of API_KEY from .env,
otherwise the backend answers 401.
"""

import secrets
from typing import Optional

from fastapi import HTTPException, Security, status
from fastapi.security import APIKeyHeader

from app.config import settings

# Reads the X-API-Key header, and adds an "Authorize" button in /docs
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def require_api_key(api_key: Optional[str] = Security(api_key_header)) -> None:
    valid = (
        settings.API_KEY
        and api_key
        and secrets.compare_digest(api_key, settings.API_KEY)
    )
    if not valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API key",
        )