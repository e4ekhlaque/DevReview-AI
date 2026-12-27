from datetime import datetime
import re
from typing import Literal

from pydantic import Field, field_validator

from app.schemas.common import APIModel


ReviewModel = Literal["Fast", "Balanced", "Deep analysis"]
MinimumSeverity = Literal["Low", "Medium", "High"]


class WorkspaceSettingsUpdate(APIModel):
    workspace_name: str = Field(min_length=1, max_length=120)
    review_model: ReviewModel
    minimum_severity: MinimumSeverity
    notification_email: str = Field(min_length=3, max_length=320)
    auto_review: bool

    @field_validator("notification_email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", normalized):
            raise ValueError("Enter a valid notification email.")
        return normalized


class WorkspaceSettingsRead(WorkspaceSettingsUpdate):
    updated_at: datetime


class DashboardSummary(APIModel):
    repositories: int
    open_pull_requests: int
    reviews_completed: int
    findings: int
    average_score: int
