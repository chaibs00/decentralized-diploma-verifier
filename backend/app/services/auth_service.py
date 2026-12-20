"""
University sign-in with a wallet (MetaMask), as a second way next to the API key.

1. create_challenge(address): a one-time message with a random nonce
2. The university signs it in MetaMask (personal_sign: free, no transaction)
3. login(address, signature): checks that
     - the signature really comes from that address
     - the address is this backend's university (the one whose key signs the diplomas)
     - the address is a trusted issuer on-chain (IssuerRegistry)
   then returns a session token, sent by the frontend as "Authorization: Bearer <token>".

Nonces and sessions are kept in memory: a backend restart signs everyone out.
"""

import secrets
import time
from datetime import datetime, timezone
from typing import Optional

from eth_account import Account
from eth_account.messages import encode_defunct
from web3 import Web3

from app.services import blockchain, identity

NONCE_TTL_SECONDS = 5 * 60  # time to sign the message
SESSION_TTL_SECONDS = 8 * 60 * 60  # how long a sign-in lasts

_challenges: dict[str, tuple[str, float]] = {}  # address -> (message, expires at)
_sessions: dict[str, tuple[str, float]] = {}  # token -> (address, expires at)


class AuthFailed(Exception):
    """Unknown or expired nonce, or the signature doesn't match the address."""


class NotUniversity(Exception):
    """The wallet is valid but isn't the university's (trusted) wallet."""


def create_challenge(address: str) -> str:
    """A new one-time message for this address to sign."""
    address = Web3.to_checksum_address(address)
    issued_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    message = (
        "DiplomaChain - University sign-in\n\n"
        "Sign this message to prove you own this wallet.\n"
        "It is free: no transaction, no gas.\n\n"
        f"Address: {address}\n"
        f"Nonce: {secrets.token_hex(16)}\n"
        f"Issued at: {issued_at}"
    )
    _challenges[address] = (message, time.time() + NONCE_TTL_SECONDS)
    return message


def login(address: str, signature: str) -> tuple[str, datetime]:
    """Check the signed message. Returns (session token, expiry date)."""
    address = Web3.to_checksum_address(address)

    # 1. The message we sent must exist and still be valid (each nonce works once)
    challenge = _challenges.pop(address, None)
    if challenge is None or challenge[1] < time.time():
        raise AuthFailed("No valid sign-in message for this address. Ask for a new one.")
    message = challenge[0]

    # 2. Who signed it?
    try:
        signer = Account.recover_message(encode_defunct(text=message), signature=signature)
    except Exception:
        raise AuthFailed("Unreadable signature")
    if signer != address:
        raise AuthFailed("The signature doesn't match this address")

    # 3. Is it this backend's university, recognised on-chain?
    if address != identity.get_university_address() or not blockchain.is_trusted_issuer(address):
        raise NotUniversity("This wallet is not the university's recognised wallet")

    # 4. Open a session
    token = secrets.token_urlsafe(32)
    expires_at = time.time() + SESSION_TTL_SECONDS
    _sessions[token] = (address, expires_at)
    return token, datetime.fromtimestamp(expires_at, tz=timezone.utc)


def check_session(token: str) -> Optional[str]:
    """The address behind a session token, or None if unknown or expired."""
    session = _sessions.get(token)
    if session is None:
        return None
    if session[1] < time.time():
        _sessions.pop(token, None)
        return None
    return session[0]