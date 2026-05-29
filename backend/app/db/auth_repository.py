from app.db.database import get_connection


def create_user(username: str, password_hash: str, salt: str) -> int:
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            INSERT INTO users (username, password_hash, salt)
            VALUES (?, ?, ?)
            """,
            (username, password_hash, salt),
        )
        conn.commit()
        return int(cur.lastrowid)
    finally:
        conn.close()


def get_user_by_username(username: str) -> dict | None:
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT id, username, password_hash, salt FROM users WHERE username = ?",
            (username,),
        ).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def create_session(user_id: int, token: str) -> None:
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO sessions (user_id, token)
            VALUES (?, ?)
            """,
            (user_id, token),
        )
        conn.commit()
    finally:
        conn.close()


def get_user_by_token(token: str) -> dict | None:
    conn = get_connection()
    try:
        row = conn.execute(
            """
            SELECT users.id, users.username
            FROM sessions
            JOIN users ON users.id = sessions.user_id
            WHERE sessions.token = ?
            """,
            (token,),
        ).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def log_access(user_id: int, event: str) -> None:
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO access_logs (user_id, event)
            VALUES (?, ?)
            """,
            (user_id, event),
        )
        conn.commit()
    finally:
        conn.close()


def get_access_history(user_id: int, limit: int = 30) -> list[dict]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT id, event, created_at
            FROM access_logs
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (user_id, max(1, min(limit, 200))),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()
