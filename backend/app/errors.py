"""
Turns the app's exceptions into HTTP error responses, in one place.

Follows the error format from the design: {"detail": "..."}.
Any route can let these exceptions go up: FastAPI calls the matching
handler and sends the right status code.
"""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app import db
from app.services.blockchain import (
    BlockchainUnavailable,
    ContractRejected,
    ContractsNotDeployed,
    TransactionFailed,
)
from app.services.diplomas import DiplomaAlreadyRevoked, DiplomaNotFound
from app.services.identity import IdentityNotConfigured

# Contract error message → (HTTP status, detail)
CONTRACT_ERRORS = {
    "Already anchored": (409, "Diploma already anchored"),
    "Diploma not found": (404, "Diploma not found on-chain"),
    "Already revoked": (400, "Diploma already revoked"),
    "Not a trusted issuer": (500, "University is not a trusted issuer"),
    "Only the issuer can revoke": (500, "Backend is not the original issuer"),
}


def _error(status_code: int, detail: str) -> JSONResponse:
    return JSONResponse(status_code=status_code, content={"detail": detail})


def register_exception_handlers(app: FastAPI) -> None:
    # ---------- Diplomas ----------

    @app.exception_handler(DiplomaNotFound)
    async def diploma_not_found(request: Request, exc: DiplomaNotFound):
        return _error(404, "Diploma not found")

    @app.exception_handler(DiplomaAlreadyRevoked)
    async def diploma_already_revoked(request: Request, exc: DiplomaAlreadyRevoked):
        return _error(400, "Diploma already revoked")

    # ---------- Blockchain ----------

    @app.exception_handler(ContractRejected)
    async def contract_rejected(request: Request, exc: ContractRejected):
        status_code, detail = CONTRACT_ERRORS.get(exc.reason, (500, f"Contract refused: {exc.reason}"))
        return _error(status_code, detail)

    @app.exception_handler(BlockchainUnavailable)
    async def blockchain_unavailable(request: Request, exc: BlockchainUnavailable):
        return _error(503, "Blockchain unavailable")

    @app.exception_handler(ContractsNotDeployed)
    async def contracts_not_deployed(request: Request, exc: ContractsNotDeployed):
        return _error(503, str(exc))

    @app.exception_handler(TransactionFailed)
    async def transaction_failed(request: Request, exc: TransactionFailed):
        return _error(500, str(exc))

    @app.exception_handler(IdentityNotConfigured)
    async def identity_not_configured(request: Request, exc: IdentityNotConfigured):
        return _error(500, str(exc))

    # ---------- Database ----------

    @app.exception_handler(db.DatabaseUnavailable)
    async def database_unavailable(request: Request, exc: db.DatabaseUnavailable):
        return _error(503, "Database unavailable")

    @app.exception_handler(db.DuplicateDiploma)
    async def duplicate_diploma(request: Request, exc: db.DuplicateDiploma):
        return _error(409, "Diploma already exists")