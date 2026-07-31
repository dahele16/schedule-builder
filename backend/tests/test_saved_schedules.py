import importlib
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine
from sqlmodel.pool import StaticPool


def build_app_with_test_database(monkeypatch):
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    monkeypatch.setenv("SECRET_KEY", "a-test-secret-with-more-than-thirty-two-characters")
    monkeypatch.setenv("GOOGLE_OAUTH_CLIENT_ID", "test-client-id")
    monkeypatch.setenv("GOOGLE_OAUTH_CLIENT_SECRET", "test-client-secret")

    import backend.config as config

    config.clear_settings_cache()
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    import backend.models  # noqa: F401

    SQLModel.metadata.create_all(engine)

    import backend.database as database
    import backend.auth as auth
    import backend.routers.saved_schedules as saved_schedules
    import backend.main as main

    importlib.reload(database)
    auth = importlib.reload(auth)
    saved_schedules = importlib.reload(saved_schedules)
    app_module = importlib.reload(main)

    def get_test_session():
        with Session(engine) as session:
            yield session

    app_module.app.dependency_overrides[database.get_session] = get_test_session
    app_module.app.dependency_overrides[auth.get_session] = get_test_session
    app_module.app.dependency_overrides[saved_schedules.get_session] = get_test_session
    return app_module.app, engine, auth


def sample_schedule(schedule_id: str = "schedule-1") -> dict:
    return {
        "id": schedule_id,
        "sections": [
            {
                "id": "cop-001",
                "courseCode": "COP3530",
                "label": "001",
                "meetings": [{"day": "M", "start": "09:00", "end": "10:15"}],
            }
        ],
        "score": 90.0,
        "explanation": [{"factor": "morning", "weight": 5, "impact": 10}],
    }


def create_google_user(engine, username: str, google_sub: str):
    from backend.models import User

    with Session(engine) as session:
        user = User(
            username=username,
            hashed_password="oauth-google",
            google_sub=google_sub,
            email=username,
        )
        session.add(user)
        session.commit()
        session.refresh(user)
        return user.id, user.username


def auth_cookie(auth_module, username: str, user_id: int) -> dict[str, str]:
    from backend.config import get_settings
    from backend.models import User

    token = auth_module.create_session_token(
        User(id=user_id, username=username, hashed_password="oauth-google"),
        timedelta(minutes=30),
    )
    return {get_settings().session_cookie_name: token}


def test_anonymous_generation_remains_available(monkeypatch):
    app, _engine, _auth = build_app_with_test_database(monkeypatch)

    with TestClient(app) as client:
        response = client.post(
            "/schedules/generate",
            json={
                "courses": [
                    {
                        "code": "COP3530",
                        "sections": [
                            {"id": "cop-001", "label": "001", "meetings": [{"day": "M", "start": "09:00", "end": "10:15"}]}
                        ],
                    }
                ]
            },
        )

    assert response.status_code == 200
    assert response.json()["schedules"][0]["sections"][0]["id"] == "cop-001"


def test_save_requires_authenticated_session(monkeypatch):
    app, _engine, _auth = build_app_with_test_database(monkeypatch)

    with TestClient(app) as client:
        response = client.post("/saved-schedules", json={"name": "Fall plan", "schedule": sample_schedule()})

    assert response.status_code == 401


def test_authenticated_user_can_save_and_list_owned_schedule(monkeypatch):
    app, engine, auth = build_app_with_test_database(monkeypatch)
    user_id, username = create_google_user(engine, "student@example.com", "google-1")

    with TestClient(app) as client:
        response = client.post(
            "/saved-schedules",
            json={"name": "Fall plan", "schedule": sample_schedule()},
            cookies=auth_cookie(auth, username, user_id),
        )
        list_response = client.get("/saved-schedules", cookies=auth_cookie(auth, username, user_id))

    assert response.status_code == 201
    assert response.json()["name"] == "Fall plan"
    assert list_response.status_code == 200
    assert [item["name"] for item in list_response.json()] == ["Fall plan"]


def test_users_cannot_list_each_others_saved_schedules(monkeypatch):
    app, engine, auth = build_app_with_test_database(monkeypatch)
    first_id, first_username = create_google_user(engine, "first@example.com", "google-1")
    second_id, second_username = create_google_user(engine, "second@example.com", "google-2")

    with TestClient(app) as client:
        first_cookies = auth_cookie(auth, first_username, first_id)
        second_cookies = auth_cookie(auth, second_username, second_id)
        assert client.post("/saved-schedules", json={"name": "First plan", "schedule": sample_schedule("schedule-1")}, cookies=first_cookies).status_code == 201
        assert client.post("/saved-schedules", json={"name": "Second plan", "schedule": sample_schedule("schedule-2")}, cookies=second_cookies).status_code == 201
        response = client.get("/saved-schedules", cookies=first_cookies)

    assert response.status_code == 200
    assert [item["name"] for item in response.json()] == ["First plan"]


def test_save_without_schedule_payload_is_rejected(monkeypatch):
    app, engine, auth = build_app_with_test_database(monkeypatch)
    user_id, username = create_google_user(engine, "student@example.com", "google-1")

    with TestClient(app) as client:
        response = client.post(
            "/saved-schedules",
            json={"name": "Fall plan"},
            cookies=auth_cookie(auth, username, user_id),
        )

    assert response.status_code == 422
