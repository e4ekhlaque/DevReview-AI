from datetime import datetime
from uuid import UUID

from pydantic import Field

from app.schemas.common import APIModel


class RepositoryCreate(APIModel):
    owner: str = Field(min_length=1, max_length=100, pattern=r"^[A-Za-z0-9_.-]+$")
    name: str = Field(min_length=1, max_length=100, pattern=r"^[A-Za-z0-9_.-]+$")


class RepositoryRead(APIModel):
    id: UUID
    owner: str
    name: str
    full_name: str
    default_branch: str
    language: str | None
    open_pull_requests: int
    created_at: datetime
