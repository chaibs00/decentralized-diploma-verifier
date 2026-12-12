"""
Entry point of the FastAPI application.

Creates the app, allows the frontend's origin (CORS) and plugs in
the routers.

Run (from backend/):
    uvicorn app.main:app --reload
Then open http://localhost:8000/docs
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routes import credentials, verify

from app.routes import blockchain, credentials, verify


app = FastAPI(
    title="University Backend - Diploma Verification",
    version="0.1.0",
    description="Issues, signs, anchors and revokes diplomas (W3C VC + Ethereum).",
)

# Allow the React frontend to call the API from the browser
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=[settings.FRONTEND_ORIGIN],
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

app.include_router(credentials.router)
app.include_router(verify.router)
app.include_router(blockchain.router)


@app.get("/health", tags=["Health"], summary="Check that the server is running")
def health():
    return {"status": "ok"}

