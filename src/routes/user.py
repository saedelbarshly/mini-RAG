from typing import Annotated
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.exc import IntegrityError
from controllers import OTPController, UserController
from helpers.session_cookie import clear_session_cookie, set_session_cookie
from models import CodePurpose
from models.UserCodeModel import UserCodeModel
from models.UserModel import UserModel
from models.db_schemes import User
from .schemes.user import (
    EmailRequest,
    MessageResponse,
    RegisterRequest,
    RegisterResponse,
    ResetPasswordRequest,
    TokenResponse,
    UserResponse,
    VerifyEmailRequest,
)
from .dependencies import get_current_user, get_user_controller


user_router = APIRouter(
    prefix="/api/v1/user",
    tags=["api_v1", "user"],
)


def user_response(user: User) -> dict:
    return {
        "id": user.id,
        "user_uuid": str(user.user_uuid),
        "name": user.name,
        "email": user.email,
        "is_verified": user.is_verified,
    }


def sign_in(response: Response, user: User, user_controller: UserController) -> dict:
    """Set the cookie for the website, and return the token for scripts."""
    token = user_controller.create_access_token(
        data={"sub": str(user.user_uuid), "ver": user.token_version}
    )
    set_session_cookie(response, token)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_response(user),
    }


def invalid_code_exception() -> HTTPException:
    # One error for every reason, so it does not tell who has an account.
    return HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Invalid or expired code.",
    )


async def get_otp_controller(request: Request) -> OTPController:
    user_code_model = await UserCodeModel.create_instance(db_client=request.app.state.db_client)
    return OTPController(user_code_model=user_code_model)


@user_router.post("/register", status_code=status.HTTP_201_CREATED, response_model=RegisterResponse)
async def register_user(
    request: Request,
    register_request: RegisterRequest,
    background_tasks: BackgroundTasks,
    user_controller: Annotated[UserController, Depends(get_user_controller)],
    otp_controller: Annotated[OTPController, Depends(get_otp_controller)],
):
    user_model = await UserModel.create_instance(db_client=request.app.state.db_client)

    email = register_request.email.strip().lower()
    if await user_model.get_user_by_email(email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user_data = User(
        name=register_request.name,
        email=email,
        password=await user_controller.create_hash_password(register_request.password),
    )

    try:
        user = await user_model.create_user(user=user_data)
    except IntegrityError as exc:
        constraint_name = getattr(exc.orig, "constraint_name", None)
        if constraint_name is None:
            constraint_name = getattr(
                getattr(exc.orig, "diag", None),
                "constraint_name",
                None,
            )
        if constraint_name == "users_email_key":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            ) from exc
        raise

    background_tasks.add_task(otp_controller.send_code, user, CodePurpose.VERIFY_EMAIL)

    return {
        "message": "Account created. Enter the code sent to your email.",
        "user": user_response(user),
    }


@user_router.post("/verify-email", response_model=TokenResponse)
async def verify_email(
    request: Request,
    response: Response,
    verify_request: VerifyEmailRequest,
    user_controller: Annotated[UserController, Depends(get_user_controller)],
    otp_controller: Annotated[OTPController, Depends(get_otp_controller)],
):
    user_model = await UserModel.create_instance(db_client=request.app.state.db_client)

    user = await user_model.get_user_by_email(verify_request.email.strip().lower())
    if user is None or not await otp_controller.check(
        user_id=user.id,
        purpose=CodePurpose.VERIFY_EMAIL,
        code=verify_request.code,
    ):
        raise invalid_code_exception()

    user = await user_model.mark_verified(user.id)
    if user is None:
        raise invalid_code_exception()

    return sign_in(response, user, user_controller)


@user_router.post("/resend-code", response_model=MessageResponse)
async def resend_code(
    request: Request,
    email_request: EmailRequest,
    background_tasks: BackgroundTasks,
    otp_controller: Annotated[OTPController, Depends(get_otp_controller)],
):
    user_model = await UserModel.create_instance(db_client=request.app.state.db_client)

    user = await user_model.get_user_by_email(email_request.email.strip().lower())
    if user is not None and not user.is_verified:
        background_tasks.add_task(otp_controller.send_code, user, CodePurpose.VERIFY_EMAIL)

    return {"message": "If this account needs verification, a code has been sent."}


@user_router.post("/login", response_model=TokenResponse)
async def user_login(
    request: Request,
    response: Response,
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    user_controller: Annotated[UserController, Depends(get_user_controller)],
):
    user_model = await UserModel.create_instance(db_client=request.app.state.db_client)

    email = form_data.username.strip().lower()
    user = await user_model.get_user_by_email(email=email)
    # verify_password checks a dummy hash when the user is missing, so both
    # failure paths take the same time.
    password_ok = await user_controller.verify_password(
        form_data.password,
        user.password if user is not None else None,
    )
    if user is None or not password_ok:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Only after the password is correct, so it does not tell who has an account.
    if not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Verify your email before signing in.",
        )

    return sign_in(response, user, user_controller)


@user_router.post("/logout", response_model=MessageResponse)
async def user_logout(
    request: Request,
    response: Response,
    current_user: Annotated[User, Depends(get_current_user)],
):
    # Signs the user out on all their devices.
    user_model = await UserModel.create_instance(db_client=request.app.state.db_client)
    await user_model.revoke_tokens(current_user.id)
    clear_session_cookie(response)

    return {"message": "Signed out."}


@user_router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(
    request: Request,
    email_request: EmailRequest,
    background_tasks: BackgroundTasks,
    otp_controller: Annotated[OTPController, Depends(get_otp_controller)],
):
    user_model = await UserModel.create_instance(db_client=request.app.state.db_client)

    user = await user_model.get_user_by_email(email_request.email.strip().lower())
    if user is not None:
        background_tasks.add_task(otp_controller.send_code, user, CodePurpose.PASSWORD_RESET)

    return {"message": "If an account exists for this email, a code has been sent."}


@user_router.post("/reset-password", response_model=MessageResponse)
async def reset_password(
    request: Request,
    reset_request: ResetPasswordRequest,
    user_controller: Annotated[UserController, Depends(get_user_controller)],
    otp_controller: Annotated[OTPController, Depends(get_otp_controller)],
):
    user_model = await UserModel.create_instance(db_client=request.app.state.db_client)

    user = await user_model.get_user_by_email(reset_request.email.strip().lower())
    if user is None or not await otp_controller.check(
        user_id=user.id,
        purpose=CodePurpose.PASSWORD_RESET,
        code=reset_request.code,
    ):
        raise invalid_code_exception()

    is_saved = await user_model.reset_password(
        user_id=user.id,
        hashed_password=await user_controller.create_hash_password(reset_request.new_password),
    )
    if not is_saved:
        raise invalid_code_exception()

    return {"message": "Password changed. Sign in with the new password."}


@user_router.get("/profile", response_model=UserResponse)
async def get_user_profile(
    current_user: Annotated[User, Depends(get_current_user)],
):
    return user_response(current_user)
