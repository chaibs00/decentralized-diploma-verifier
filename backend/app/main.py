"""
Entry point of the FastAPI application.

Creates the app, allows the frontend's origin (CORS), plugs in the
routers, and prepares the database (indexes) at startup.

Run (from backend/):
    uvicorn app.main:app --reload
Then open http://localhost:8000/docs
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import db
from app.config import settings
from app.errors import register_exception_handlers
from app.routes import auth_routes, blockchain, credentials, holders, issuer, verify


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Runs once at startup
    try:
        db.init_db()
        print("MongoDB ready")
    except db.DatabaseUnavailable as e:
        print(f"WARNING: MongoDB not ready at startup: {e}")
    yield
    # (nothing to do at shutdown)


app = FastAPI(
    title="University Backend - Diploma Verification",
    version="0.1.0",
    description="Issues, signs, anchors and revokes diplomas (W3C VC + Ethereum).",
    lifespan=lifespan,
)

register_exception_handlers(app)

# Allow the React frontend to call the API from the browser
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(credentials.router)
app.include_router(verify.router)
app.include_router(blockchain.router)
app.include_router(issuer.router)
app.include_router(holders.router)
app.include_router(auth_routes.router)


@app.get("/health", tags=["Health"], summary="Check that the server and database are running")
def health():
    try:
        db.ping()
        database = "ok"
    except db.DatabaseUnavailable:
        database = "unavailable"
    return {"status": "ok", "database": database}