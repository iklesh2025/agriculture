import sqlite3

from fastapi import APIRouter, Header, HTTPException, status

from app.db.auth_repository import get_access_history, get_user_by_token
from app.models.auth_models import AuthResult, LoginInput, SignUpInput
from app.services.auth_service import login_user, register_user


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/signup", response_model=AuthResult)
def signup(payload: SignUpInput) -> AuthResult:
    username = payload.username.strip().lower()
    try:
        _, token = register_user(username, payload.password)
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Username already exists.")
    return AuthResult(token=token, username=username)


@router.post("/register", response_model=AuthResult)
def register(payload: SignUpInput) -> AuthResult:
    return signup(payload)


@router.post("/login", response_model=AuthResult)
def login(payload: LoginInput) -> AuthResult:
    username = payload.username.strip().lower()
    result = login_user(username, payload.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials.")
    _, token = result
    return AuthResult(token=token, username=username)


@router.get("/me")
def me(authorization: str | None = Header(default=None)) -> dict:
    user = _require_user(authorization)
    return {"id": user["id"], "username": user["username"]}


@router.get("/access-history")
def access_history(authorization: str | None = Header(default=None)) -> list[dict]:
    user = _require_user(authorization)
    return get_access_history(int(user["id"]))


def _require_user(authorization: str | None) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing token.")
    token = authorization.replace("Bearer ", "", 1).strip()
    user = get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token.")
    return user
