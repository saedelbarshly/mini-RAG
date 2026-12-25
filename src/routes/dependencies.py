from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer

from controllers import UserController
from helpers.config import get_settings
from helpers.session_cookie import SESSION_COOKIE
from models import ResponseSignal
from models.ProjectModel import ProjectModel
from models.UserModel import UserModel
from models.db_schemes import Project, User

# auto_error is off because the website sends a cookie instead of the header.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/user/login", auto_error=False)


def get_user_controller() -> UserController:
    settings = get_settings()
    return UserController(
        secert_key=settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES,
    )


async def get_current_user(
    request: Request,
    bearer_token: Annotated[str | None, Depends(oauth2_scheme)],
) -> User:
    """Resolve the bearer token or the session cookie to a User, or raise 401.

    A bearer token is used first, so a script that sends a bad one gets 401.

    Add `Depends(get_current_user)` to any route that needs authentication.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    token = bearer_token if bearer_token is not None else request.cookies.get(SESSION_COOKIE)
    if token is None:
        raise credentials_exception
    verified = get_user_controller().verify_access_token(token)
    if verified is None:
        raise credentials_exception
    subject, token_version = verified

    try:
        user_uuid = UUID(subject)
    except ValueError:
        raise credentials_exception

    user_model = await UserModel.create_instance(db_client=request.app.state.db_client)
    user = await user_model.get_user_by_uuid(user_uuid)
    # The version changes on logout and password reset.
    if user is None or user.token_version != token_version:
        raise credentials_exception
    return user


def project_not_found_exception() -> HTTPException:
    # The same for a missing project and someone else's, so ids cannot be probed.
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=ResponseSignal.PROJECT_NOT_FOUND.value,
    )


async def get_current_project(
    request: Request,
    project_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
) -> Project:
    """Return the project in the URL if the signed-in user owns it, or raise 404."""
    project_model = await ProjectModel.create_instance(db_client=request.app.state.db_client)
    project = await project_model.get_project(
        project_id=project_id,
        owner_id=current_user.id,
    )
    if project is None:
        raise project_not_found_exception()
    return project
