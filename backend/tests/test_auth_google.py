import importlib
from urllib.parse import parse_qs, urlparse

from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine, select
from sqlmodel.pool import StaticPool


def build_app_with_test_database(monkeypatch):
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    monkeypatch.setenv("SECRET_KEY", "a-test-secret-with-more-than-thirty-two-characters")
    monkeypatch.setenv("GOOGLE_OAUTH_CLIENT_ID", "test-client-id")
    monkeypatch.setenv("GOOGLE_OAUTH_CLIENT_SECRET", "test-client-secret")
    monkeypatch.setenv("API_BASE_URL", "http://testserver")
    monkeypatch.setenv("FRONTEND_BASE_URL", "http://frontend.local")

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
    import backend.routers.auth_google as auth_google
    import backend.main as main

    importlib.reload(database)
    importlib.reload(auth)
    auth_google = importlib.reload(auth_google)
    app_module = importlib.reload(main)

    def get_test_session():
        with Session(engine) as session:
            yield session

    app_module.app.dependency_overrides[database.get_session] = get_test_session
    app_module.app.dependency_overrides[auth_google.get_session] = get_test_session
    return app_module.app, engine


class MockHTTPResponse:
    def __init__(self, status_code: int, payload: dict):
        self.status_code = status_code
        self._payload = payload

    def json(self) -> dict:
        return self._payload


def set_cookie_headers(response) -> list[str]:
    return response.headers.get_list("set-cookie")


def assert_oauth_state_cookie_cleared(response) -> None:
    cookies = set_cookie_headers(response)
    assert any(
        cookie.startswith("schedule_builder_oauth_state=") and "Max-Age=0" in cookie and "HttpOnly" in cookie
        for cookie in cookies
    )


def test_google_start_sets_http_only_state_cookie_and_redirects(monkeypatch):
    app, _engine = build_app_with_test_database(monkeypatch)

    with TestClient(app) as client:
        response = client.get("/auth/google/start", follow_redirects=False)

    assert response.status_code == 307
    location = response.headers["location"]
    params = parse_qs(urlparse(location).query)
    assert params["client_id"] == ["test-client-id"]
    assert params["redirect_uri"] == ["http://testserver/auth/google/callback"]
    assert params["state"][0]
    cookie = response.headers["set-cookie"]
    assert "schedule_builder_oauth_state=" in cookie
    assert "HttpOnly" in cookie
    assert "SameSite=lax" in cookie


def test_google_callback_rejects_state_mismatch_before_token_exchange(monkeypatch):
    app, _engine = build_app_with_test_database(monkeypatch)

    def fail_post(*args, **kwargs):  # pragma: no cover - assertion if called
        raise AssertionError("token exchange should not run for invalid state")

    monkeypatch.setattr("backend.routers.auth_google.httpx.post", fail_post)

    with TestClient(app) as client:
        response = client.get(
            "/auth/google/callback?code=abc&state=wrong",
            cookies={"schedule_builder_oauth_state": "expected"},
        )

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid OAuth state"
    assert_oauth_state_cookie_cleared(response)


def test_google_callback_exchanges_code_server_side_and_sets_session_cookie(monkeypatch):
    app, engine = build_app_with_test_database(monkeypatch)
    calls = {"token": None, "userinfo": None}

    def fake_post(url, data, timeout):
        calls["token"] = {"url": url, "data": data, "timeout": timeout}
        return MockHTTPResponse(200, {"access_token": "google-access-token"})

    def fake_get(url, headers, timeout):
        calls["userinfo"] = {"url": url, "headers": headers, "timeout": timeout}
        return MockHTTPResponse(200, {"sub": "google-sub-1", "email": "student@example.com", "name": "Student Example"})

    monkeypatch.setattr("backend.routers.auth_google.httpx.post", fake_post)
    monkeypatch.setattr("backend.routers.auth_google.httpx.get", fake_get)

    with TestClient(app) as client:
        response = client.get(
            "/auth/google/callback?code=auth-code&state=expected",
            cookies={"schedule_builder_oauth_state": "expected"},
            follow_redirects=False,
        )

    assert response.status_code == 303
    assert response.headers["location"] == "http://frontend.local"
    assert calls["token"]["data"]["code"] == "auth-code"
    assert calls["token"]["data"]["client_secret"] == "test-client-secret"
    assert calls["userinfo"]["headers"] == {"Authorization": "Bearer google-access-token"}
    set_cookie = response.headers["set-cookie"]
    assert "schedule_builder_session=" in set_cookie
    assert "HttpOnly" in set_cookie
    assert_oauth_state_cookie_cleared(response)

    from backend.models import User

    with Session(engine) as session:
        user = session.exec(select(User).where(User.google_sub == "google-sub-1")).one()
        assert user.username == "student@example.com"
        assert user.display_name == "Student Example"


def test_google_callback_cancel_saves_no_user(monkeypatch):
    app, engine = build_app_with_test_database(monkeypatch)

    with TestClient(app) as client:
        response = client.get(
            "/auth/google/callback?error=access_denied&state=expected",
            cookies={"schedule_builder_oauth_state": "expected"},
        )

    assert response.status_code == 400
    assert_oauth_state_cookie_cleared(response)
    from backend.models import User

    with Session(engine) as session:
        assert session.exec(select(User)).all() == []
