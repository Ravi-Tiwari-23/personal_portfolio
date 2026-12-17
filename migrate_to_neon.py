
import argparse
import sqlite3
from pathlib import Path

from sqlalchemy import (
    create_engine,
    MetaData,
    select,
    func,
    text,
    Boolean,
)

from run import app
from app.extensions import db


parser = argparse.ArgumentParser()
parser.add_argument("--apply", action="store_true")
args = parser.parse_args()

SOURCE_DB = Path(
    "instance/portfolio-backup-20261217-103621.sqlite3"
).resolve()

TABLES = [
    "technologies",
    "projects",
    "project_technologies",
    "project_images",
    "skills",
    "certificates",
    "experiences",
    "site_settings",
]

if not SOURCE_DB.is_file():
    raise RuntimeError("SQLite backup not found.")

source_engine = create_engine(
    "sqlite://",
    creator=lambda: sqlite3.connect(
        SOURCE_DB.as_uri() + "?mode=ro",
        uri=True,
    ),
)

with app.app_context():

    if db.engine.dialect.name != "postgresql":
        raise RuntimeError(
            "Destination must be PostgreSQL."
        )

    if app.config.get("AUTO_SEED"):
        raise RuntimeError("Set AUTO_SEED=0 first.")

    source_metadata = MetaData()
    target_metadata = MetaData()

    source_metadata.reflect(
        bind=source_engine,
        only=TABLES,
    )

    target_metadata.reflect(
        bind=db.engine,
        only=TABLES,
    )

    print("\nSQLITE TO NEON MIGRATION")
    print("=" * 55)
    print("Mode:", "APPLY" if args.apply else "DRY RUN")

    total = 0

    with source_engine.connect() as source:
        with db.engine.connect() as target:

            transaction = target.begin()

            try:
                # Prevent concurrent changes during migration.
                for name in sorted(TABLES):
                    target.execute(
                        text(
                            f'LOCK TABLE "{name}" '
                            "IN SHARE ROW EXCLUSIVE MODE"
                        )
                    )

                # Validate destination before inserting.
                for name in TABLES:
                    src = source_metadata.tables[name]
                    dst = target_metadata.tables[name]

                    if set(src.columns.keys()) != set(
                        dst.columns.keys()
                    ):
                        raise RuntimeError(
                            f"Schema mismatch: {name}"
                        )

                    count = target.execute(
                        select(func.count()).select_from(dst)
                    ).scalar_one()

                    if count != 0:
                        raise RuntimeError(
                            f"{name} is not empty. "
                            "Migration stopped."
                        )

                # SQLAlchemy determines dependency order.
                for dst in target_metadata.sorted_tables:

                    name = dst.name

                    if name not in TABLES:
                        continue

                    src = source_metadata.tables[name]

                    rows = [
                        dict(row)
                        for row in source.execute(
                            select(src)
                        ).mappings()
                    ]

                    # Normalize SQLite boolean values.
                    for row in rows:
                        for column in dst.columns:
                            if (
                                isinstance(column.type, Boolean)
                                and row[column.name] is not None
                            ):
                                row[column.name] = bool(
                                    row[column.name]
                                )

                    if rows:
                        target.execute(dst.insert(), rows)

                    verified = target.execute(
                        select(func.count()).select_from(dst)
                    ).scalar_one()

                    if verified != len(rows):
                        raise RuntimeError(
                            f"Count mismatch: {name}"
                        )

                    total += verified

                    print(
                        f"{name:25} "
                        f"{verified:4} records verified"
                    )

                if args.apply:

                    # Reset PostgreSQL ID sequences.
                    for name in TABLES:
                        table = target_metadata.tables[name]

                        if "id" not in table.columns:
                            continue

                        sequence = target.execute(
                            text(
                                "SELECT pg_get_serial_sequence("
                                ":table_name, 'id')"
                            ),
                            {"table_name": name},
                        ).scalar_one()

                        if sequence:
                            maximum = target.execute(
                                select(func.max(table.c.id))
                            ).scalar_one()

                            if maximum is not None:
                                target.execute(
                                    text(
                                        "SELECT setval("
                                        "CAST(:seq AS regclass), "
                                        ":value, true)"
                                    ),
                                    {
                                        "seq": sequence,
                                        "value": maximum,
                                    },
                                )

                    transaction.commit()
                    print("\nMIGRATION SUCCESSFUL")
                    print(f"Total records migrated: {total}")

                else:
                    transaction.rollback()
                    print("\nDRY RUN SUCCESSFUL")
                    print(f"Total records verified: {total}")
                    print("No content records committed.")

            except Exception:
                if transaction.is_active:
                    transaction.rollback()

                print("\nMIGRATION FAILED")
                print("Content transaction rolled back.")
                raise

source_engine.dispose()
