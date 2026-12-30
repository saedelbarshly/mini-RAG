"""The cookie that keeps a user signed in on the website.

It holds the same token that scripts send as a bearer header. HttpOnly keeps it
away from JavaScript, and SameSite=Lax stops other sites from sending requests with it.
"""
from fastapi import Response

from .config import get_settings

SESSION_COOKIE = "session"


def _write(response: Response, value: str, max_age: int) -> None:
    response.set_cookie(
        key=SESSION_COOKIE,
        value=value,
        max_age=max_age,
        path="/",
        secure=get_settings().COOKIE_SECURE,
        httponly=True,
        samesite="lax",
    )


def set_session_cookie(response: Response, token: str) -> None:
    # Ends together with the token inside it.
    _write(response, token, max_age=get_settings().ACCESS_TOKEN_EXPIRE_MINUTES * 60)


def clear_session_cookie(response: Response) -> None:
    _write(response, "", max_age=0)
