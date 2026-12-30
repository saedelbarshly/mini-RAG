from pydantic import BaseModel, EmailStr, Field

class UserBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr = Field(...)

class RegisterRequest(UserBase):
    # Upper bound keeps Argon2 hashing cost bounded for huge inputs.
    password: str = Field(..., min_length=8, max_length=128)


class EmailRequest(BaseModel):
    """For resend-code and forgot-password."""
    email: EmailStr = Field(...)


class VerifyEmailRequest(EmailRequest):
    code: str = Field(..., min_length=4, max_length=10, pattern=r"^[0-9]+$")


class ResetPasswordRequest(VerifyEmailRequest):
    # Same limits as RegisterRequest.
    new_password: str = Field(..., min_length=8, max_length=128)


class UserResponse(BaseModel):
    id: int
    user_uuid: str
    name: str
    # Not EmailStr: an address that was accepted once must not fail here later.
    email: str
    is_verified: bool


class MessageResponse(BaseModel):
    message: str


class RegisterResponse(MessageResponse):
    user: UserResponse


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse
