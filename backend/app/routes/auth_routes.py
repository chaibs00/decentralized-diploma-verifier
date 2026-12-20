"""
Routes for /auth: university sign-in with a wallet (MetaMask).

GET  /auth/nonce?address=0x...  → the message to sign
POST /auth/login                → checks the signature, returns a session token

The token is then sent as "Authorization: Bearer <token>" on the admin
routes, instead of the X-API-Key header (both ways work).
"""

from datetime import datetime

from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.models.diploma import ETH_ADDRESS_PATTERN
from app.services import auth_service as auth


router = APIRouter(prefix="/auth", tags=["Auth"])

# A wallet signature: "0x" + 65 bytes (130 hex characters)
SIGNATURE_PATTERN = r"^0x[a-fA-F0-9]{130}$"


class NonceResponse(BaseModel):
    message: str


class LoginRequest(BaseModel):
    address: str = Field(pattern=ETH_ADDRESS_PATTERN)
    signature: str = Field(pattern=SIGNATURE_PATTERN)


class LoginResponse(BaseModel):
    token: str
    address: str
    expiresAt: datetime


@router.get("/nonce", response_model=NonceResponse, summary="Get a message to sign (wallet sign-in)")
def get_nonce(address: str = Query(pattern=ETH_ADDRESS_PATTERN)):
    return NonceResponse(message=auth.create_challenge(address))


@router.post("/login", response_model=LoginResponse, summary="Sign in with a signed message (wallet sign-in)")
def login(data: LoginRequest):
    try:
        token, expires_at = auth.login(data.address, data.signature)
    except auth.AuthFailed as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))
    except auth.NotUniversity as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    return LoginResponse(token=token, address=data.address, expiresAt=expires_at)