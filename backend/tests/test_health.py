import importlib

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient


def test_readiness_reports_database_and_current_migration(monkeypatch, tmp_path):
    database_url = f"sqlite:///{tmp_path / 'ready.db'}"
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", database_url)
    monkeypatch.setenv("SECRET_KEY", "a-test-secret-with-more-than-thirty-two-characters")

    import backend.config as config
    config.clear_settings_cache()
    command.upgrade(Config("alembic.ini"), "head")

    import backend.database as database
    import backend.routers.health as health
    import backend.main as main
    importlib.reload(database)
    importlib.reload(health)
    app_module = importlib.reload(main)

    with TestClient(app_module.app) as client:
        response = client.get("/ready")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ready"
    assert body["database"]["connected"] is True
    assert body["database"]["configured"] is True
    assert body["database"]["dialect"] == "sqlite"
    assert "ready.db" not in str(body)
    assert body["migrations"]["up_to_date"] is True
    assert "a-test-secret" not in str(body)


def test_readiness_reports_not_ready_when_database_is_unavailable(monkeypatch):
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///Z:/missing-directory/not-ready.db")
    monkeypatch.setenv("SECRET_KEY", "a-test-secret-with-more-than-thirty-two-characters")

    import backend.config as config
    config.clear_settings_cache()
    import backend.database as database
    import backend.routers.health as health
    import backend.main as main
    importlib.reload(database)
    importlib.reload(health)
    app_module = importlib.reload(main)

    with TestClient(app_module.app) as client:
        response = client.get("/ready")

    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "not_ready"
    assert body["database"]["connected"] is False
    assert body["database"]["configured"] is True
    assert body["database"]["dialect"] == "sqlite"
    assert "missing-directory" not in str(body)


def test_readiness_database_signal_redacts_postgres_credentials(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DATABASE_URL", "postgresql://student:super-secret-password@db.example.test/schedule")
    monkeypatch.setenv("SECRET_KEY", "a-production-secret-with-more-than-thirty-two-characters")
    monkeypatch.setenv("GOOGLE_OAUTH_CLIENT_ID", "production-client-id")
    monkeypatch.setenv("GOOGLE_OAUTH_CLIENT_SECRET", "production-client-secret")
    monkeypatch.setenv("CORS_ORIGINS", "https://schedule.example.test")

    import backend.config as config
    config.clear_settings_cache()
    import backend.routers.health as health
    importlib.reload(health)

    status_body = health.get_safe_database_status(database_ready=False)

    assert status_body == {
        "connected": False,
        "configured": True,
        "dialect": "postgresql",
        "driver": "psycopg",
        "persistent_required": True,
    }
    assert "super-secret-password" not in str(status_body)
    assert "db.example.test" not in str(status_body)
