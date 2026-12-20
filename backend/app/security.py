"""
Access check for the admin endpoints.

Admin routes add `dependencies=[Depends(require_admin)]`. The request must
then prove it's the university, in one of two ways:
- the header `X-API-Key` with the value of API_KEY from .env, or
- the header `Authorization: Bearer <token>`, with a token from a wallet
  sign-in (POST /auth/login).
Otherwise the backend answers 401.
"""

import secrets
from typing import Optional

from fastapi import HTTPException, Security, status
from fastapi.security import APIKeyHeader, HTTPAuthorizationCredentials, HTTPBearer

from app.config import settings
from app.services import auth_service

# Read the two headers, and add "Authorize" buttons in /docs
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)
bearer = HTTPBearer(auto_error=False)


def _valid_api_key(api_key: Optional[str]) -> bool:
    return bool(settings.API_KEY and api_key and secrets.compare_digest(api_key, settings.API_KEY))


def require_admin(
    api_key: Optional[str] = Security(api_key_header),
    credentials: Optional[HTTPAuthorizationCredentials] = Security(bearer),
) -> None:
    if _valid_api_key(api_key):
        return
    if credentials and auth_service.check_session(credentials.credentials):
        return
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Sign in with the API key or the university's wallet",
    )