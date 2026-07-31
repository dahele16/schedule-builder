from sqlalchemy import text
from sqlmodel import Session, create_engine

from .config import get_settings


def build_engine(database_url: str | None = None):
    settings = get_settings()
    url = database_url or settings.effective_database_url
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    return create_engine(url, echo=settings.echo_sql, pool_pre_ping=True, connect_args=connect_args)


engine = build_engine()

def get_session():
    with Session(engine) as session:
        yield session


def init_db():
    settings = get_settings()
    if settings.environment != "local":
        return
    from .models import SQLModel

    SQLModel.metadata.create_all(engine)


def check_database_connection() -> bool:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return True
    except Exception:
        return False

