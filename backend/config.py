from functools import lru_cache
from typing import Annotated, Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


Environment = Literal["local", "test", "preview", "production"]

LOCAL_CORS_ORIGINS = [
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Schedule Builder API"
    environment: Environment = Field(default="local", alias="APP_ENV")
    database_url: str | None = Field(default=None, alias="DATABASE_URL")
    migration_database_url: str | None = Field(default=None, alias="MIGRATION_DATABASE_URL")
    secret_key: str = Field(default="local-development-secret-change-me", alias="SECRET_KEY")
    cors_origins: Annotated[list[str], NoDecode] = Field(default_factory=lambda: LOCAL_CORS_ORIGINS.copy())
    echo_sql: bool = Field(default=False, alias="ECHO_SQL")
    api_base_url: str = Field(default="http://127.0.0.1:8000", alias="API_BASE_URL")
    frontend_base_url: str = Field(default="http://127.0.0.1:5173", alias="FRONTEND_BASE_URL")
    google_oauth_client_id: str | None = Field(default=None, alias="GOOGLE_OAUTH_CLIENT_ID")
    google_oauth_client_secret: str | None = Field(default=None, alias="GOOGLE_OAUTH_CLIENT_SECRET")
    google_oauth_authorize_url: str = Field(default="https://accounts.google.com/o/oauth2/v2/auth", alias="GOOGLE_OAUTH_AUTHORIZE_URL")
    google_oauth_token_url: str = Field(default="https://oauth2.googleapis.com/token", alias="GOOGLE_OAUTH_TOKEN_URL")
    google_oauth_userinfo_url: str = Field(default="https://openidconnect.googleapis.com/v1/userinfo", alias="GOOGLE_OAUTH_USERINFO_URL")
    oauth_state_cookie_name: str = Field(default="schedule_builder_oauth_state", alias="OAUTH_STATE_COOKIE_NAME")
    session_cookie_name: str = Field(default="schedule_builder_session", alias="SESSION_COOKIE_NAME")
    session_cookie_secure: bool = Field(default=False, alias="SESSION_COOKIE_SECURE")
    session_expire_minutes: int = Field(default=60 * 24 * 7, alias="SESSION_EXPIRE_MINUTES")

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @model_validator(mode="after")
    def validate_environment(self) -> "Settings":
        if self.environment in {"preview", "production"}:
            if not self.database_url:
                raise ValueError("DATABASE_URL is required for preview and production environments")
            if not self.database_url.startswith(("postgresql://", "postgresql+psycopg://", "postgres://")):
                raise ValueError("DATABASE_URL must point to Postgres for preview and production environments")
            if self.secret_key == "local-development-secret-change-me" or len(self.secret_key) < 32:
                raise ValueError("SECRET_KEY must be set to a strong value for preview and production environments")
            if any("*" in origin for origin in self.cors_origins):
                raise ValueError("Wildcard CORS origins are not allowed for preview and production environments")
            if any(not origin.startswith("https://") for origin in self.cors_origins):
                raise ValueError("CORS origins must use explicit HTTPS origins for preview and production environments")
            if not self.google_oauth_client_id:
                raise ValueError("GOOGLE_OAUTH_CLIENT_ID is required for preview and production environments")
            if not self.google_oauth_client_secret:
                raise ValueError("GOOGLE_OAUTH_CLIENT_SECRET is required for preview and production environments")
        return self

    @property
    def safe_public_config(self) -> dict[str, str | list[str]]:
        return {
            "app_name": self.app_name,
            "environment": self.environment,
            "cors_origins": self.cors_origins,
            "database": "configured" if self.database_url else "local-default",
        }

    @property
    def google_oauth_redirect_uri(self) -> str:
        return f"{self.api_base_url.rstrip('/')}/auth/google/callback"

    @property
    def effective_database_url(self) -> str:
        return normalize_database_url(self.database_url or "sqlite:///./database.db")

    @property
    def effective_migration_database_url(self) -> str:
        return normalize_database_url(self.migration_database_url or self.effective_database_url)


def normalize_database_url(url: str) -> str:
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url.removeprefix("postgres://")
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url.removeprefix("postgresql://")
    return url


@lru_cache
def get_settings() -> Settings:
    return Settings()


def clear_settings_cache() -> None:
    get_settings.cache_clear()
