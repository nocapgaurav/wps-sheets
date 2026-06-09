"""Database engine and session configuration."""

import logging
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.common.config import settings
from app.common.db.base import Base

logger = logging.getLogger(__name__)

DATABASE_URL = f"sqlite+pysqlite:///{settings.database_path}"

engine = create_engine(
    DATABASE_URL,
    echo=False,
    future=True,
    connect_args={"check_same_thread": False},
)


@event.listens_for(engine, "connect")
def _set_sqlite_pragmas(dbapi_connection: object, _connection_record: object) -> None:
    """Apply SQLite pragmas on every connection.

    SQLite serializes writes; with the default ``busy_timeout=0`` any write that
    arrives while another write txn holds the lock fails *immediately* with
    "database is locked" → HTTP 500. This surfaced as intermittent FetchError
    500s whenever the UI fired several mutations close together (e.g. applying a
    table style, which emits one format call per row band).

    - ``busy_timeout=5000`` → a contending writer waits up to 5s for the lock
      instead of erroring out.
    - ``journal_mode=WAL`` → readers don't block the writer (and vice-versa).
    - ``synchronous=NORMAL`` → safe + fast under WAL.
    """
    cursor = dbapi_connection.cursor()  # type: ignore[attr-defined]
    try:
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA busy_timeout=5000")
        cursor.execute("PRAGMA synchronous=NORMAL")
    finally:
        cursor.close()


SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def init_db() -> None:
    """Run Alembic migrations to ensure database is up to date."""

    import os

    # Register all silo models with Base.metadata for create_all()
    import app.launcher.models  # noqa: F401
    import app.sheets.models    # noqa: F401
    import app.docs.models      # noqa: F401

    # Skip migrations if we're running Alembic commands (prevent recursion)
    if os.environ.get("ALEMBIC_RUNNING"):
        return

    # Get the path to alembic.ini (3 parents up: db/ → common/ → app/ → backend/)
    backend_root = Path(__file__).resolve().parents[3]
    alembic_ini_path = backend_root / "alembic.ini"

    if not alembic_ini_path.exists():
        logger.warning(
            f"alembic.ini not found at {alembic_ini_path}. "
            "Falling back to create_all() - migrations are not configured."
        )
        Base.metadata.create_all(bind=engine)
        return

    # Create Alembic config and run migrations
    alembic_cfg = Config(str(alembic_ini_path))
    try:
        # Set environment variable to prevent recursion
        os.environ["ALEMBIC_RUNNING"] = "1"
        # Upgrade to the latest migration (head)
        command.upgrade(alembic_cfg, "head")
        logger.info("Database migrations applied successfully")
    except Exception as e:
        logger.error(f"Failed to run migrations: {e}")
        raise
    finally:
        # Clean up environment variable
        os.environ.pop("ALEMBIC_RUNNING", None)
