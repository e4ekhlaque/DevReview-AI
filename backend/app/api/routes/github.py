from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.connection import get_db
from app.models.repository import Repository
from app.models.user import User
from app.schemas.repository import RepositoryCreate, RepositoryRead
from app.services.github import (
    GitHubServiceError,
    get_public_repository,
    list_open_pull_requests,
)


router = APIRouter(tags=["repositories"])


@router.get("/repositories", response_model=list[RepositoryRead])
def list_repositories(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[Repository]:
    return list(
        db.scalars(
            select(Repository)
            .where(Repository.user_id == user.id)
            .order_by(Repository.created_at.desc())
        )
    )


@router.post(
    "/repositories",
    response_model=RepositoryRead,
    status_code=status.HTTP_201_CREATED,
)
async def connect_repository(
    payload: RepositoryCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Repository:
    try:
        remote = await get_public_repository(payload.owner, payload.name)
    except GitHubServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    full_name = str(remote.get("full_name") or f"{payload.owner}/{payload.name}")
    existing = db.scalar(
        select(Repository).where(
            Repository.user_id == user.id,
            func.lower(Repository.full_name) == full_name.lower(),
        )
    )
    if existing is not None:
        raise HTTPException(status_code=409, detail="This repository is already connected.")

    repository = Repository(
        user_id=user.id,
        owner=str(remote.get("owner", {}).get("login", payload.owner)),
        name=str(remote.get("name", payload.name)),
        full_name=full_name,
        default_branch=str(remote.get("default_branch") or "main")[:255],
        language=remote.get("language"),
    )
    db.add(repository)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="This repository is already connected.") from None
    db.refresh(repository)
    return repository


@router.delete("/repositories/{repository_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_repository(
    repository_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    repository = db.scalar(
        select(Repository).where(
            Repository.id == repository_id,
            Repository.user_id == user.id,
        )
    )
    if repository is None:
        raise HTTPException(status_code=404, detail="Repository not found.")
    db.delete(repository)
    db.commit()


@router.get("/repositories/{repository_id}/pull-requests")
async def repository_pull_requests(
    repository_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[dict]:
    repository = db.scalar(
        select(Repository).where(
            Repository.id == repository_id,
            Repository.user_id == user.id,
        )
    )
    if repository is None:
        raise HTTPException(status_code=404, detail="Repository not found.")
    try:
        pull_requests = await list_open_pull_requests(repository.owner, repository.name)
    except GitHubServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
    repository.open_pull_requests = len(pull_requests)
    db.commit()
    return pull_requests
