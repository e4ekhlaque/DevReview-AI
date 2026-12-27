from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user
from app.database.connection import get_db
from app.models.finding import ReviewFinding
from app.models.repository import Repository
from app.models.review import Review
from app.models.user import User
from app.models.workspace_settings import WorkspaceSettings
from app.schemas.review import (
    FindingResolution,
    ReviewCreate,
    ReviewRead,
)
from app.services.github import GitHubServiceError, get_pull_request
from app.services.review_provider import ReviewProviderError, analyze_pull_request


router = APIRouter(prefix="/reviews", tags=["reviews"])


def _review_response(review: Review) -> ReviewRead:
    return ReviewRead.model_validate(
        {
            "id": review.id,
            "repository_id": review.repository_id,
            "repository_name": review.repository.full_name,
            "pull_number": review.pull_number,
            "title": review.title,
            "author": review.author,
            "branch": review.branch,
            "status": review.status,
            "score": review.score,
            "summary": review.summary,
            "created_at": review.created_at,
            "findings": review.findings,
        }
    )


@router.get("", response_model=list[ReviewRead])
def list_reviews(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[ReviewRead]:
    reviews = db.scalars(
        select(Review)
        .options(selectinload(Review.repository), selectinload(Review.findings))
        .where(Review.user_id == user.id)
        .order_by(Review.created_at.desc())
    )
    return [_review_response(review) for review in reviews]


@router.post("", response_model=ReviewRead, status_code=status.HTTP_201_CREATED)
async def create_review(
    payload: ReviewCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ReviewRead:
    repository = db.scalar(
        select(Repository).where(
            Repository.id == payload.repository_id,
            Repository.user_id == user.id,
        )
    )
    if repository is None:
        raise HTTPException(status_code=404, detail="Repository not found.")

    workspace_settings = db.scalar(
        select(WorkspaceSettings).where(WorkspaceSettings.user_id == user.id)
    )
    review_mode = workspace_settings.review_model if workspace_settings else "Balanced"
    minimum_severity = (
        workspace_settings.minimum_severity.lower() if workspace_settings else "low"
    )
    try:
        pull_request = await get_pull_request(
            repository.owner, repository.name, payload.pull_number
        )
        analysis = await analyze_pull_request(
            repository.full_name,
            pull_request["title"],
            pull_request["patch"],
            review_mode=review_mode,
        )
    except GitHubServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
    except ReviewProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    review = db.scalar(
        select(Review).where(
            Review.repository_id == repository.id,
            Review.pull_number == payload.pull_number,
        )
    )
    if review is None:
        review = Review(
            user_id=user.id,
            repository_id=repository.id,
            pull_number=payload.pull_number,
            title=pull_request["title"],
            author=pull_request["author"],
            branch=pull_request["branch"],
            status="completed",
            score=analysis.score,
            summary=analysis.summary,
        )
        db.add(review)
        db.flush()
    else:
        review.user_id = user.id
        review.title = pull_request["title"]
        review.author = pull_request["author"]
        review.branch = pull_request["branch"]
        review.status = "completed"
        review.score = analysis.score
        review.summary = analysis.summary
        review.findings.clear()

    severity_rank = {"critical": 0, "high": 1, "medium": 2, "low": 3, "info": 4}
    minimum_rank = {"high": 1, "medium": 2, "low": 3}[minimum_severity]
    review.findings.extend(
        ReviewFinding(
            severity=finding.severity,
            title=finding.title,
            description=finding.description,
            file_path=finding.file_path,
            line_start=finding.line_start,
            line_end=finding.line_end,
            suggestion=finding.suggestion,
        )
        for finding in analysis.findings
        if severity_rank[finding.severity] <= minimum_rank
    )
    db.commit()
    db.refresh(review)
    return _review_response(review)


@router.get("/{review_id}", response_model=ReviewRead)
def read_review(
    review_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ReviewRead:
    review = db.scalar(
        select(Review)
        .options(selectinload(Review.repository), selectinload(Review.findings))
        .where(Review.id == review_id, Review.user_id == user.id)
    )
    if review is None:
        raise HTTPException(status_code=404, detail="Review not found.")
    return _review_response(review)


@router.patch("/{review_id}/findings/{finding_id}", response_model=ReviewRead)
def update_finding(
    review_id: UUID,
    finding_id: UUID,
    payload: FindingResolution,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ReviewRead:
    review = db.scalar(
        select(Review)
        .options(selectinload(Review.repository), selectinload(Review.findings))
        .where(Review.id == review_id, Review.user_id == user.id)
    )
    if review is None:
        raise HTTPException(status_code=404, detail="Review not found.")
    finding = next((item for item in review.findings if item.id == finding_id), None)
    if finding is None:
        raise HTTPException(status_code=404, detail="Finding not found.")
    finding.resolved = payload.resolved
    db.commit()
    db.refresh(review)
    return _review_response(review)
