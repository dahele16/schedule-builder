from datetime import timedelta
from secrets import token_urlsafe
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from fastapi.responses import JSONResponse, RedirectResponse
from sqlmodel import Session, select

from backend.auth import create_session_token
from backend.config import get_settings
from backend.database import get_session
from backend.models import User


router = APIRouter(prefix="/auth/google", tags=["auth"])


def clear_oauth_state_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        settings.oauth_state_cookie_name,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite="lax",
    )


def oauth_error_response(status_code: int, detail: str) -> Response:
    response = JSONResponse(status_code=status_code, content={"detail": detail})
    clear_oauth_state_cookie(response)
    return response


@router.get("/start")
def start_google_oauth() -> Response:
    settings = get_settings()
    if not settings.google_oauth_client_id or not settings.google_oauth_client_secret:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Google OAuth is not configured")

    state = token_urlsafe(32)
    params = {
        "client_id": settings.google_oauth_client_id,
        "redirect_uri": settings.google_oauth_redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "access_type": "offline",
        "prompt": "consent",
    }
    response = RedirectResponse(f"{settings.google_oauth_authorize_url}?{urlencode(params)}", status_code=status.HTTP_307_TEMPORARY_REDIRECT)
    response.set_cookie(
        settings.oauth_state_cookie_name,
        state,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite="lax",
        max_age=600,
    )
    return response


@router.get("/callback")
def google_oauth_callback(
    request: Request,
    code: str | None = Query(default=None),
    state: str | None = Query(default=None),
    error: str | None = Query(default=None),
    session: Session = Depends(get_session),
) -> Response:
    settings = get_settings()
    expected_state = request.cookies.get(settings.oauth_state_cookie_name)

    if error:
        return oauth_error_response(status.HTTP_400_BAD_REQUEST, "Google OAuth was cancelled or failed")
    if not code:
        return oauth_error_response(status.HTTP_400_BAD_REQUEST, "OAuth code is required")
    if not state or not expected_state or state != expected_state:
        return oauth_error_response(status.HTTP_400_BAD_REQUEST, "Invalid OAuth state")
    if not settings.google_oauth_client_id or not settings.google_oauth_client_secret:
        return oauth_error_response(status.HTTP_503_SERVICE_UNAVAILABLE, "Google OAuth is not configured")

    token_response = httpx.post(
        settings.google_oauth_token_url,
        data={
            "code": code,
            "client_id": settings.google_oauth_client_id,
            "client_secret": settings.google_oauth_client_secret,
            "redirect_uri": settings.google_oauth_redirect_uri,
            "grant_type": "authorization_code",
        },
        timeout=10,
    )
    if token_response.status_code >= 400:
        return oauth_error_response(status.HTTP_400_BAD_REQUEST, "Google token exchange failed")
    access_token = token_response.json().get("access_token")
    if not access_token:
        return oauth_error_response(status.HTTP_400_BAD_REQUEST, "Google token exchange failed")

    userinfo_response = httpx.get(
        settings.google_oauth_userinfo_url,
        headers={"Authorization": f"Bearer {access_token}"},
        timeout=10,
    )
    if userinfo_response.status_code >= 400:
        return oauth_error_response(status.HTTP_400_BAD_REQUEST, "Google user lookup failed")

    profile = userinfo_response.json()
    google_sub = profile.get("sub")
    email = profile.get("email")
    if not google_sub or not email:
        return oauth_error_response(status.HTTP_400_BAD_REQUEST, "Google profile is missing required identity fields")

    user = session.exec(select(User).where(User.google_sub == google_sub)).first()
    if user is None:
        user = session.exec(select(User).where(User.username == email)).first()
    if user is None:
        user = User(
            username=email,
            hashed_password="oauth-google",
            google_sub=google_sub,
            email=email,
            display_name=profile.get("name"),
        )
        session.add(user)
    else:
        user.google_sub = google_sub
        user.email = email
        user.display_name = profile.get("name") or user.display_name
    session.commit()
    session.refresh(user)

    session_token = create_session_token(user, timedelta(minutes=settings.session_expire_minutes))
    redirect = RedirectResponse(settings.frontend_base_url, status_code=status.HTTP_303_SEE_OTHER)
    clear_oauth_state_cookie(redirect)
    redirect.set_cookie(
        settings.session_cookie_name,
        session_token,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite="lax",
        max_age=settings.session_expire_minutes * 60,
    )
    return redirect
