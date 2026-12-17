"""Copy portfolio records from SQLite into an empty, migrated PostgreSQL database."""

import argparse
import os
from pathlib import Path
import sqlite3
import sys

from sqlalchemy import create_engine, func, inspect, select, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import SQLAlchemyError

from app import models


BATCH_SIZE = 500
TABLES = tuple(models.db.metadata.sorted_tables)


class MigrationError(Exception):
    pass


def read_only_source(path):
    uri = path.resolve(strict=True).as_uri() + "?mode=ro"
    return create_engine("sqlite://", creator=lambda: sqlite3.connect(uri, uri=True))


def counts(connection):
    return {table.name: connection.scalar(select(func.count()).select_from(table)) for table in TABLES}


def check_schema(connection, label):
    inspector = inspect(connection)
    expected = {table.name for table in TABLES}
    actual = set(inspector.get_table_names())
    if actual - expected - {"alembic_version"}:
        raise MigrationError(f"{label} contains extra tables. Use a database dedicated to this portfolio.")
    for table in TABLES:
        if table.name not in actual:
            raise MigrationError(f"{label} is missing {table.name}. Bring a copy to the current schema first.")
        columns = {column["name"] for column in inspector.get_columns(table.name)}
        if columns != set(table.columns.keys()):
            raise MigrationError(f"{label} columns differ for {table.name}. Bring a copy to the current schema first.")


def restart_sequence(connection, table, next_id):
    # ALTER SEQUENCE RESTART is transactional, unlike setval().
    sequence = connection.execute(text("""
        SELECT n.nspname, c.relname
        FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE c.oid = pg_get_serial_sequence(:table, 'id')::regclass
    """), {"table": table.name}).one_or_none()
    if sequence is None:
        raise MigrationError(f"PostgreSQL has no ID sequence for {table.name}.")
    quote = connection.dialect.identifier_preparer.quote_identifier
    name = ".".join(quote(part) for part in sequence)
    connection.exec_driver_sql(f"ALTER SEQUENCE {name} RESTART WITH {next_id}")


def migrate(source, target, source_counts):
    target.exec_driver_sql("SET LOCAL search_path TO public")
    target.exec_driver_sql("SET LOCAL lock_timeout TO '5s'")
    check_schema(target, "PostgreSQL")
    quote = target.dialect.identifier_preparer.quote_identifier
    names = ", ".join(quote(table.name) for table in TABLES)
    target.exec_driver_sql(f"LOCK TABLE {names} IN SHARE ROW EXCLUSIVE MODE")
    if any(counts(target).values()):
        raise MigrationError("The PostgreSQL tables must be empty. Existing records were left intact.")

    for table in TABLES:
        rows = source.execute(select(table)).mappings()
        for batch in rows.partitions(BATCH_SIZE):
            target.execute(table.insert(), [dict(row) for row in batch])

    if counts(target) != source_counts:
        raise MigrationError("PostgreSQL row counts differ from SQLite. Import rolled back.")
    for table in TABLES:
        if list(table.primary_key.columns.keys()) == ["id"]:
            maximum = target.scalar(select(func.max(table.c.id))) or 0
            restart_sequence(target, table, max(1, maximum + 1))


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sqlite", required=True, type=Path, help="Path to a local SQLite database or backup.")
    parser.add_argument("--apply", action="store_true", help="Copy to the empty database in PORTFOLIO_MIGRATION_DATABASE_URL.")
    args = parser.parse_args(argv)
    try:
        with read_only_source(args.sqlite).connect() as source:
            source.exec_driver_sql("BEGIN")
            check_schema(source, "SQLite")
            if source.exec_driver_sql("PRAGMA foreign_key_check").first():
                raise MigrationError("SQLite contains broken foreign keys. Repair a copy before importing.")
            source_counts = counts(source)
            for name, count in source_counts.items():
                print(f"{name}: {count}")
            if not args.apply:
                print("Preview only. No data was written.")
                return 0

            url = make_url(os.getenv("PORTFOLIO_MIGRATION_DATABASE_URL") or "sqlite://")
            if url.get_backend_name() not in {"postgresql", "postgres"} or not url.database:
                raise MigrationError("Set PORTFOLIO_MIGRATION_DATABASE_URL to the direct PostgreSQL connection URL.")
            engine = create_engine(url.set(drivername="postgresql+psycopg"), hide_parameters=True)
            try:
                with engine.begin() as target:
                    migrate(source, target, source_counts)
            finally:
                engine.dispose()
            print("Import committed. Row counts match and PostgreSQL ID sequences are ready.")
            return 0
    except MigrationError as error:
        print(str(error), file=sys.stderr)
    except (OSError, SQLAlchemyError, ValueError) as error:
        # Database exceptions can embed record data or connection details.
        print(f"Migration failed ({type(error).__name__}). Check the source schema, target permissions and connectivity.", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
