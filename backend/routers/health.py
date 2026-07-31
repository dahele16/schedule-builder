from fastapi import APIRouter, status
from fastapi.responses import JSONResponse
from sqlalchemy.engine.url import make_url

from alembic.config import Config
from alembic.runtime.migration import MigrationContext
from alembic.script import ScriptDirectory

from ..config import get_settings
from ..database import engine


router = APIRouter(tags=["Health"])


def get_migration_status() -> dict[str, str | bool | None]:
    try:
        alembic_config = Config("alembic.ini")
        script = ScriptDirectory.from_config(alembic_config)
        head_revision = script.get_current_head()
        with engine.connect() as connection:
            context = MigrationContext.configure(connection)
            current_revision = context.get_current_revision()
        return {
            "current_revision": current_revision,
            "head_revision": head_revision,
            "up_to_date": current_revision == head_revision,
        }
    except Exception:
        return {"current_revision": None, "head_revision": None, "up_to_date": False}


def get_safe_database_status(database_ready: bool) -> dict[str, str | bool]:
    settings = get_settings()
    url = make_url(settings.effective_database_url)
    return {
        "connected": database_ready,
        "configured": bool(settings.database_url),
        "dialect": url.get_backend_name(),
        "driver": url.get_driver_name(),
        "persistent_required": settings.environment in {"preview", "production"},
    }


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/ready")
def readiness():
    settings = get_settings()
    database_ready = False
    try:
        with engine.connect() as connection:
            connection.exec_driver_sql("SELECT 1")
        database_ready = True
    except Exception:
        database_ready = False

    migrations = get_migration_status()
    ready = database_ready and bool(migrations["up_to_date"])
    body = {
        "status": "ready" if ready else "not_ready",
        "environment": settings.environment,
        "database": get_safe_database_status(database_ready),
        "migrations": migrations,
    }
    return JSONResponse(status_code=status.HTTP_200_OK if ready else status.HTTP_503_SERVICE_UNAVAILABLE, content=body)
