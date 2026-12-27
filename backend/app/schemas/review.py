from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from app.schemas.common import APIModel


Severity = Literal["critical", "high", "medium", "low", "info"]


class ReviewCreate(APIModel):
    repository_id: UUID
    pull_number: int = Field(ge=1)


class FindingRead(APIModel):
    id: UUID
    severity: Severity
    title: str
    description: str
    file_path: str
    line_start: int | None
    line_end: int | None
    suggestion: str | None
    resolved: bool


class ReviewRead(APIModel):
    id: UUID
    repository_id: UUID
    repository_name: str
    pull_number: int
    title: str
    author: str
    branch: str
    status: str
    score: int
    summary: str
    created_at: datetime
    findings: list[FindingRead]


class FindingResolution(APIModel):
    resolved: bool


class FeedbackCreate(APIModel):
    rating: Literal["helpful", "not_helpful"]
    comment: str | None = Field(default=None, max_length=2000)


class ReviewFeedbackRead(APIModel):
    id: UUID
    review_id: UUID
    rating: str
    comment: str | None
    created_at: datetime
