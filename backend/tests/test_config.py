import pytest
from pydantic import ValidationError

from backend.config import Settings, normalize_database_url


def test_valid_production_environment_exposes_safe_public_config():
    settings = Settings(
        APP_ENV="production",
        DATABASE_URL="postgresql://user:password@example.neon.tech/schedule?sslmode=require",
        SECRET_KEY="a-production-secret-with-more-than-thirty-two-characters",
        GOOGLE_OAUTH_CLIENT_ID="production-client-id",
        GOOGLE_OAUTH_CLIENT_SECRET="production-client-secret",
        cors_origins="https://schedule.example.com",
    )

    assert settings.safe_public_config["environment"] == "production"
    assert settings.safe_public_config["database"] == "configured"
    assert "password" not in str(settings.safe_public_config)
    assert "production-client-secret" not in str(settings.safe_public_config)


def test_cors_origins_accept_comma_separated_values():
    settings = Settings(
        cors_origins="http://localhost:5173, http://127.0.0.1:5173,https://schedule.example.com",
    )

    assert settings.cors_origins == [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://schedule.example.com",
    ]


def test_local_cors_defaults_include_vite_origins():
    settings = Settings()

    assert "http://localhost:5173" in settings.cors_origins
    assert "http://127.0.0.1:5173" in settings.cors_origins


def test_missing_production_database_url_is_rejected_without_secret_leak():
    with pytest.raises(ValidationError) as error:
        Settings(
            APP_ENV="production",
            SECRET_KEY="a-production-secret-with-more-than-thirty-two-characters",
        )

    message = str(error.value)
    assert "DATABASE_URL is required" in message
    assert "a-production-secret" not in message


def test_production_database_must_be_postgres():
    with pytest.raises(ValidationError, match="Postgres"):
        Settings(
            APP_ENV="production",
            DATABASE_URL="sqlite:///./database.db",
            SECRET_KEY="a-production-secret-with-more-than-thirty-two-characters",
        )


def test_preview_rejects_wildcard_cors_origins():
    with pytest.raises(ValidationError, match="Wildcard CORS origins"):
        Settings(
            APP_ENV="preview",
            DATABASE_URL="postgresql://user:password@example.neon.tech/schedule?sslmode=require",
            SECRET_KEY="a-preview-secret-with-more-than-thirty-two-characters",
            GOOGLE_OAUTH_CLIENT_ID="preview-client-id",
            GOOGLE_OAUTH_CLIENT_SECRET="preview-client-secret",
            cors_origins="https://preview.example.com, *",
        )


def test_production_rejects_non_https_cors_origins():
    with pytest.raises(ValidationError, match="explicit HTTPS origins"):
        Settings(
            APP_ENV="production",
            DATABASE_URL="postgresql://user:password@example.neon.tech/schedule?sslmode=require",
            SECRET_KEY="a-production-secret-with-more-than-thirty-two-characters",
            GOOGLE_OAUTH_CLIENT_ID="production-client-id",
            GOOGLE_OAUTH_CLIENT_SECRET="production-client-secret",
            cors_origins="http://schedule.example.com",
        )


def test_postgres_url_is_normalized_for_psycopg_driver():
    assert normalize_database_url("postgres://user:pass@host/db") == "postgresql+psycopg://user:pass@host/db"
