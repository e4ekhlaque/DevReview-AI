from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.connection import get_db
from app.models.finding import ReviewFinding
from app.models.repository import Repository
from app.models.review import Review
from app.models.user import User
from app.models.workspace_settings import WorkspaceSettings
from app.schemas.workspace import (
    DashboardSummary,
    WorkspaceSettingsRead,
    WorkspaceSettingsUpdate,
)


router = APIRouter(tags=["workspace"])


def _get_or_create_settings(db: Session, user: User) -> WorkspaceSettings:
    settings = db.scalar(
        select(WorkspaceSettings).where(WorkspaceSettings.user_id == user.id)
    )
    if settings is not None:
        return settings
    settings = WorkspaceSettings(
        user_id=user.id,
        workspace_name="My workspace",
        review_model="Balanced",
        minimum_severity="Low",
        notification_email=user.email,
        auto_review=False,
    )
    db.add(settings)
    db.commit()
    db.refresh(settings)
    return settings


@router.get("/settings", response_model=WorkspaceSettingsRead)
def read_settings(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> WorkspaceSettings:
    return _get_or_create_settings(db, user)


@router.put("/settings", response_model=WorkspaceSettingsRead)
def update_settings(
    payload: WorkspaceSettingsUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> WorkspaceSettings:
    settings = _get_or_create_settings(db, user)
    settings.workspace_name = payload.workspace_name.strip()
    settings.review_model = payload.review_model
    settings.minimum_severity = payload.minimum_severity
    settings.notification_email = payload.notification_email
    settings.auto_review = payload.auto_review
    db.commit()
    db.refresh(settings)
    return settings


@router.get("/dashboard/summary", response_model=DashboardSummary)
def dashboard_summary(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> DashboardSummary:
    repository_count = db.scalar(
        select(func.count(Repository.id)).where(Repository.user_id == user.id)
    ) or 0
    review_count = db.scalar(
        select(func.count(Review.id)).where(Review.user_id == user.id)
    ) or 0
    finding_count = db.scalar(
        select(func.count(ReviewFinding.id))
        .join(Review, Review.id == ReviewFinding.review_id)
        .where(Review.user_id == user.id)
    ) or 0
    average_score = db.scalar(
        select(func.avg(Review.score)).where(Review.user_id == user.id)
    )
    open_pull_requests = db.scalar(
        select(func.coalesce(func.sum(Repository.open_pull_requests), 0)).where(
            Repository.user_id == user.id
        )
    ) or 0
    return DashboardSummary(
        repositories=repository_count,
        open_pull_requests=open_pull_requests,
        reviews_completed=review_count,
        findings=finding_count,
        average_score=round(average_score) if average_score is not None else 0,
    )
