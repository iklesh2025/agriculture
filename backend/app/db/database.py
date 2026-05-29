import sqlite3
from pathlib import Path

from app.data.crop_profiles import CROP_PROFILES


DB_DIR = Path(__file__).resolve().parents[2] / "data"
DB_PATH = DB_DIR / "agriculture.db"


def get_connection() -> sqlite3.Connection:
    DB_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_connection()
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                token TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS access_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                event TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS crop_recommendation_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                nitrogen REAL NOT NULL,
                phosphorus REAL NOT NULL,
                potassium REAL NOT NULL,
                temperature REAL NOT NULL,
                humidity REAL NOT NULL,
                ph REAL NOT NULL,
                rainfall REAL NOT NULL,
                recommended_crop TEXT NOT NULL,
                confidence REAL NOT NULL,
                alternatives_json TEXT NOT NULL,
                insights TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_crop_recommendation_created_at
            ON crop_recommendation_records (created_at DESC)
            """
        )
        try:
            conn.execute("ALTER TABLE crop_recommendation_records ADD COLUMN user_id INTEGER")
        except sqlite3.OperationalError:
            pass
        try:
            conn.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_crop_recommendation_user
                ON crop_recommendation_records (user_id, created_at DESC)
                """
            )
        except sqlite3.OperationalError:
            pass
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS soil_analysis_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                nitrogen REAL NOT NULL,
                phosphorus REAL NOT NULL,
                potassium REAL NOT NULL,
                ph REAL NOT NULL,
                organic_matter REAL NOT NULL,
                crop_type TEXT NOT NULL,
                soil_health TEXT NOT NULL,
                soil_type TEXT NOT NULL,
                ph_status TEXT NOT NULL,
                recommendations_json TEXT NOT NULL,
                fertilizers_json TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_soil_analysis_user_created
            ON soil_analysis_records (user_id, created_at DESC)
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS market_trend_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                crop TEXT NOT NULL,
                current_price REAL NOT NULL,
                season TEXT NOT NULL,
                region TEXT NOT NULL,
                historical_prices_json TEXT NOT NULL,
                predicted_price REAL NOT NULL,
                price_change REAL NOT NULL,
                trend TEXT NOT NULL,
                confidence REAL NOT NULL,
                sell_advice TEXT NOT NULL,
                monthly_forecast_json TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_market_trend_user_created
            ON market_trend_records (user_id, created_at DESC)
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS yield_training_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                crop_type TEXT NOT NULL DEFAULT 'Rice',
                area REAL NOT NULL,
                rainfall REAL NOT NULL,
                temperature REAL NOT NULL,
                nitrogen REAL NOT NULL,
                phosphorus REAL NOT NULL,
                potassium REAL NOT NULL,
                humidity REAL NOT NULL,
                ph REAL NOT NULL,
                predicted_yield REAL NOT NULL,
                yield_per_hectare REAL NOT NULL,
                confidence INTEGER NOT NULL,
                calibration_factor REAL NOT NULL,
                actual_yield REAL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
            """
        )
        try:
            conn.execute("ALTER TABLE yield_training_records ADD COLUMN user_id INTEGER")
        except sqlite3.OperationalError:
            pass
        try:
            conn.execute(
                "ALTER TABLE yield_training_records ADD COLUMN crop_type TEXT NOT NULL DEFAULT 'Rice'"
            )
        except sqlite3.OperationalError:
            pass
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_yield_training_created_at
            ON yield_training_records (created_at DESC)
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_yield_training_user_created
            ON yield_training_records (user_id, created_at DESC)
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS crop_profiles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                crop_name TEXT NOT NULL UNIQUE,
                rainfall REAL NOT NULL,
                temperature REAL NOT NULL,
                ph REAL NOT NULL,
                nitrogen REAL NOT NULL,
                phosphorus REAL NOT NULL,
                potassium REAL NOT NULL,
                humidity REAL NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        _seed_crop_profiles(conn)
        conn.commit()
    finally:
        conn.close()


def _seed_crop_profiles(conn: sqlite3.Connection) -> None:
    for profile in CROP_PROFILES:
        conn.execute(
            """
            INSERT INTO crop_profiles (
                crop_name, rainfall, temperature, ph, nitrogen, phosphorus, potassium, humidity
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(crop_name) DO UPDATE SET
                rainfall = excluded.rainfall,
                temperature = excluded.temperature,
                ph = excluded.ph,
                nitrogen = excluded.nitrogen,
                phosphorus = excluded.phosphorus,
                potassium = excluded.potassium,
                humidity = excluded.humidity,
                updated_at = CURRENT_TIMESTAMP
            """,
            (
                str(profile["crop"]),
                float(profile["rainfall"]),
                float(profile["temperature"]),
                float(profile["ph"]),
                float(profile["nitrogen"]),
                float(profile["phosphorus"]),
                float(profile["potassium"]),
                float(profile["humidity"]),
            ),
        )
