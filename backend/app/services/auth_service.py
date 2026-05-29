import hashlib
import secrets

from app.db.auth_repository import create_session, create_user, get_user_by_username, log_access


def _hash_password(password: str, salt: str) -> str:
    return hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()


def _normalize_username(username: str) -> str:
    return username.strip().lower()


def register_user(username: str, password: str) -> tuple[int, str]:
    username = _normalize_username(username)
    salt = secrets.token_hex(16)
    password_hash = _hash_password(password, salt)
    user_id = create_user(username, password_hash, salt)
    token = secrets.token_urlsafe(32)
    create_session(user_id, token)
    log_access(user_id, "signup")
    return user_id, token


def login_user(username: str, password: str) -> tuple[int, str] | None:
    username = _normalize_username(username)
    user = get_user_by_username(username)
    if not user:
        return None
    password_hash = _hash_password(password, user["salt"])
    if password_hash != user["password_hash"]:
        return None
    token = secrets.token_urlsafe(32)
    create_session(int(user["id"]), token)
    log_access(int(user["id"]), "login")
    return int(user["id"]), token
