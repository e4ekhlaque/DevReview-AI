from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.routes import auth, feedback, github, reviews, workspace
from app.core.config import settings
from app.database.connection import engine

if settings.app_environment.lower() in {"prod", "production"}:
    jwt_secret = settings.jwt_secret.get_secret_value()
    if (
        jwt_secret == "development-only-change-before-deploying"
        or "replace-this-with" in jwt_secret.lower()
        or len(jwt_secret) < 32
    ):
        raise RuntimeError("Set a unique JWT_SECRET of at least 32 characters in production.")
    if settings.database_url.startswith("sqlite"):
        raise RuntimeError("Configure PostgreSQL before running in production.")
    if "reviewai-local-only" in settings.database_url:
        raise RuntimeError("Replace the local PostgreSQL password before production deployment.")
    if any("localhost" in origin or "127.0.0.1" in origin for origin in settings.allowed_origins):
        raise RuntimeError("Set production CORS_ORIGINS to the deployed frontend origin.")

app = FastAPI(
    title=settings.app_name,
    description="Authenticated code review workspace with GitHub and OpenAI-compatible provider integrations.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(github.router, prefix=settings.api_prefix)
app.include_router(reviews.router, prefix=settings.api_prefix)
app.include_router(feedback.router, prefix=settings.api_prefix)
app.include_router(workspace.router, prefix=settings.api_prefix)


@app.get("/")
def root() -> dict[str, str]:
    return {"message": "AI Code Reviewer API"}


@app.get("/health")
def health() -> dict[str, str]:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=503, detail="Database is unavailable.") from exc
    return {"status": "healthy", "service": settings.app_name, "database": "connected"}
