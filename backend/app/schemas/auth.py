import re
from uuid import UUID

from pydantic import Field, field_validator

from app.schemas.common import APIModel


class Credentials(APIModel):
    email: str = Field(max_length=320)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", normalized):
            raise ValueError("Enter a valid email address.")
        return normalized


class UserRead(APIModel):
    id: UUID
    email: str


class TokenRead(APIModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead
