from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.connection import get_db
from app.models.feedback import Feedback
from app.models.review import Review
from app.models.user import User
from app.schemas.review import FeedbackCreate, ReviewFeedbackRead


router = APIRouter(prefix="/reviews", tags=["feedback"])


@router.post(
    "/{review_id}/feedback",
    response_model=ReviewFeedbackRead,
    status_code=status.HTTP_201_CREATED,
)
def submit_feedback(
    review_id: UUID,
    payload: FeedbackCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Feedback:
    review = db.scalar(
        select(Review).where(Review.id == review_id, Review.user_id == user.id)
    )
    if review is None:
        raise HTTPException(status_code=404, detail="Review not found.")

    feedback = db.scalar(
        select(Feedback).where(
            Feedback.review_id == review.id,
            Feedback.user_id == user.id,
        )
    )
    if feedback is None:
        feedback = Feedback(
            review_id=review.id,
            user_id=user.id,
            rating=payload.rating,
            comment=payload.comment,
        )
        db.add(feedback)
    else:
        feedback.rating = payload.rating
        feedback.comment = payload.comment

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="Could not save feedback; please retry."
        ) from None
    db.refresh(feedback)
    return feedback
