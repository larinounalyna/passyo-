"""
migrate_add_columns.py — Place this in backend/core/ and run from there:

    cd backend\core
    python migrate_add_columns.py
"""
import sys
from pathlib import Path

# Add backend/ to sys.path so "core.*" imports resolve
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import asyncio
from sqlalchemy import text
from core.database import engine


MIGRATIONS = [
    # table,   column,                    definition
    ("projects", "late_by_days",           "INT NOT NULL DEFAULT 0"),
    ("projects", "maitre_oeuvre",          "VARCHAR(255) NULL"),
    ("projects", "maitre_ouvrage",         "VARCHAR(255) NULL"),
    ("projects", "entreprise_realisation", "VARCHAR(255) NULL"),
    ("projects", "construction_system",    "VARCHAR(255) NULL"),
]


async def column_exists(conn, table: str, column: str) -> bool:
    result = await conn.execute(text(
        "SELECT COUNT(*) FROM information_schema.columns "
        "WHERE table_schema = DATABASE() "
        "  AND table_name   = :tbl "
        "  AND column_name  = :col"
    ), {"tbl": table, "col": column})
    return result.scalar() > 0


async def run():
    async with engine.begin() as conn:
        for table, column, definition in MIGRATIONS:
            if await column_exists(conn, table, column):
                print(f"  SKIP   {table}.{column}  (already exists)")
            else:
                await conn.execute(text(
                    f"ALTER TABLE `{table}` ADD COLUMN `{column}` {definition}"
                ))
                print(f"  ADDED  {table}.{column}")

    print("\nDone. Restart uvicorn now.")


if __name__ == "__main__":
    asyncio.run(run())