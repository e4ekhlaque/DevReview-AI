from functools import lru_cache

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "AI Code Reviewer"
    app_environment: str = "development"
    api_prefix: str = "/api"
    database_url: str = (
        "postgresql+psycopg://reviewai:reviewai-local-only"
        "@127.0.0.1:5432/ai_code_reviewer"
    )
    jwt_secret: SecretStr = SecretStr("development-only-change-before-deploying")
    jwt_expire_minutes: int = 1440
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    openai_api_key: SecretStr | None = None
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"
    openai_timeout_seconds: float = 90
    github_api_url: str = "https://api.github.com"
    max_review_patch_characters: int = 60000
    max_review_files: int = 30

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
